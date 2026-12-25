/**
 * 선생님 목소리 — Gemini 음성 모델이 만드는 소리를 받는 대로 넘긴다(TRD §7-1).
 */
import type { Lang } from '../domain/card'
import type { Teacher } from '../domain/prefs'
import { GeminiError, KeyPool, checkBlocked, classifyHttpError, send, type FailKind, type GeminiPayload } from './gemini'

/** 요청 형식과 목소리가 같고 한도는 따로다. 무료 키의 한도가 작아서 앞의 것이 막히면 뒤의 것을 쓴다. */
export const VOICE_MODELS = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'] as const

/** `GET v1beta/voices`의 목소리. 고른 까닭은 LOG D3 */
export const VOICES: Record<Teacher, Record<Lang, string>> = {
  female: { ko: 'ko-kr-storyteller-9', en: 'vindemiatrix' },
  male: { ko: 'ko-kr-assistant-5', en: 'achird' },
}
export const STYLE = 'gentle, warm and unhurried, like a kind teacher talking softly to a young child'
/** 모델이 돌려주는 소리: 16비트 리틀 엔디언 PCM, 모노 */
export const SAMPLE_RATE = 24_000

/** 앞의 모델이 느리면 뒤의 모델을 불러 볼 시간을 남긴다. */
const FIRST_MODEL_MS = 3_000
/** 이보다 짧게 기다렸으면 늦었다고 그 모델을 쉬게 하지 않는다. */
const FAIR_WAIT_MS = 2_000
/** 소리와 소리 사이에 기다리는 시간 */
const STALL_MS = 4_000
const KEEP_LINES = 8
/** 키를 바꿔도 소용없는 실패. 그 모델을 한동안 부르지 않는다. */
const MODEL_REST_MS: Partial<Record<FailKind, number>> = { timeout: 60_000, server: 60_000, not_found: 3_600_000 }

export type Sound = Float32Array<ArrayBuffer>

export interface Line {
  text: string
  lang: Lang
  teacher: Teacher
}

/** 한 마디의 소리. 받는 중이거나 다 받았다. */
interface Track {
  sounds: Sound[]
  listeners: Set<(sound: Sound) => void>
  finished: Promise<void>
}

/** 조각이 표본 가운데에서 잘려도 어긋나지 않게, 남은 바이트를 다음 조각에 잇는다. */
function decoder(): (base64: string) => Sound {
  let left = ''
  return (base64) => {
    const bytes = left + atob(base64)
    const sound = new Float32Array(bytes.length >> 1)
    left = bytes.slice(sound.length * 2)
    for (let i = 0; i < sound.length; i++) {
      const value = bytes.charCodeAt(2 * i) | (bytes.charCodeAt(2 * i + 1) << 8)
      sound[i] = (value > 32_767 ? value - 65_536 : value) / 32_768
    }
    return sound
  }
}

export class TeacherVoice {
  private readonly models: { name: string; pool: KeyPool; restUntil: number }[]
  /** 다시 듣기에 쓴다. 메모리에만 있고, 오래된 것부터 버린다. */
  private readonly tracks = new Map<string, Track>()
  private downloads = new AbortController()

  constructor(keys: string[]) {
    this.models = VOICE_MODELS.map((name) => ({ name, pool: new KeyPool(keys), restUntil: 0 }))
  }

  /**
   * 소리를 받는 대로 onSound로 넘기고, 다 넘기면 끝난다. 소리를 하나도 받지 못했거나 중간에 끊기면 GeminiError.
   * 도중에 그만 들어도 이미 부른 소리는 끝까지 받아 둔다. 다시 들을 때 한도를 또 쓰지 않기 위해서다.
   */
  play(line: Line, giveUpAt: number, signal: AbortSignal, onSound: (sound: Sound) => void): Promise<void> {
    const id = `${line.teacher}/${line.lang}/${line.text}`
    const track = this.tracks.get(id) ?? this.load(id, line, giveUpAt)
    track.sounds.forEach(onSound)
    track.listeners.add(onSound)
    return new Promise<void>((resolve, reject) => {
      const leave = () => {
        track.listeners.delete(onSound)
        reject(new GeminiError('aborted'))
      }
      if (signal.aborted) return leave()
      signal.addEventListener('abort', leave)
      const settle = () => {
        track.listeners.delete(onSound)
        signal.removeEventListener('abort', leave)
      }
      track.finished.then(() => { settle(); resolve() }, (e: unknown) => { settle(); reject(e) })
    })
  }

  /** 키를 바꾸거나 지웠을 때: 받던 것을 멈추고 받아 둔 소리를 버린다. */
  close(): void {
    this.downloads.abort()
    this.downloads = new AbortController()
    this.tracks.clear()
  }

  private load(id: string, line: Line, giveUpAt: number): Track {
    const track: Track = { sounds: [], listeners: new Set(), finished: Promise.resolve() }
    const forget = () => { if (this.tracks.get(id) === track) this.tracks.delete(id) }
    this.tracks.set(id, track)
    if (this.tracks.size > KEEP_LINES) this.tracks.delete(this.tracks.keys().next().value!)
    track.finished = this.download(line, giveUpAt, track).then(
      (whole) => { if (!whole) forget() },
      (e: unknown) => {
        // 막힌 말은 다시 보내도 막힌다.
        if (!(e instanceof GeminiError && e.kind === 'blocked')) forget()
        throw e
      },
    )
    // 듣던 쪽이 모두 떠난 뒤의 실패는 알릴 곳이 없다.
    track.finished.catch(() => {})
    return track
  }

  /** 끝까지 다 받았으면 true */
  private async download(line: Line, giveUpAt: number, track: Track): Promise<boolean> {
    const { signal } = this.downloads
    const onSound = (sound: Sound) => {
      track.sounds.push(sound)
      for (const listener of [...track.listeners]) listener(sound)
    }
    const awake = this.models.filter((m) => m.restUntil <= Date.now() && m.pool.ready().length > 0)
    let last = new GeminiError('rate_limit')
    for (const [i, model] of awake.entries()) {
      for (const state of model.pool.ready()) {
        const left = giveUpAt - Date.now()
        if (left <= 0) throw last
        const firstMs = i < awake.length - 1 ? Math.min(left, FIRST_MODEL_MS) : left
        try {
          const whole = await this.request(state.key, model.name, line, firstMs, signal, onSound)
          if (track.sounds.length === 0) throw new GeminiError('empty')
          model.pool.succeed(state)
          return whole
        } catch (e) {
          if (!(e instanceof GeminiError)) throw e
          last = e
          // 다른 키나 모델로 다시 보내도 결과가 같다.
          if (e.kind === 'aborted' || e.kind === 'blocked' || e.kind === 'bad_request') throw e
          const hurried = e.kind === 'timeout' && track.sounds.length === 0 && firstMs < FAIR_WAIT_MS
          const rest = hurried ? 0 : MODEL_REST_MS[e.kind]
          if (rest) model.restUntil = Date.now() + rest
          else model.pool.fail(state, e)
          // 이미 읽기 시작한 말은 처음부터 다시 읽지 않고, 듣는 쪽이 없으면 더 부르지 않는다.
          if (track.sounds.length > 0 || track.listeners.size === 0) throw e
          // 소리 없는 답은 키를 바꿔도 같으므로 다른 모델에만 물어본다.
          if (rest || e.kind === 'empty') break
        }
      }
    }
    throw last
  }

  private async request(
    key: string, model: string, line: Line, firstMs: number, signal: AbortSignal, onSound: (sound: Sound) => void,
  ): Promise<boolean> {
    const body = JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: line.text, speechMetadata: { style: STYLE } }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: { voiceConfig: { voice: VOICES[line.teacher][line.lang] } },
        responseFormat: { audio: { mimeType: 'AUDIO_L16', sampleRate: SAMPLE_RATE } },
      },
    })
    const request = new AbortController()
    const cancel = () => request.abort()
    let timedOut = false
    const wait = (ms: number) => setTimeout(() => {
      timedOut = true
      cancel()
    }, ms)
    let timer = wait(firstMs)
    if (signal.aborted) cancel()
    signal.addEventListener('abort', cancel)
    try {
      const response = await send(key, `${model}:streamGenerateContent?alt=sse`, { method: 'POST', body, signal: request.signal })
      if (!response.ok) throw classifyHttpError(response.status, (JSON.parse((await response.text()) || '{}') ?? {}) as GeminiPayload)
      const reader = response.body!.getReader()
      const text = new TextDecoder()
      const decode = decoder()
      let rest = ''
      let whole = false
      for (;;) {
        const { done, value } = await reader.read()
        // 마지막 줄에 줄바꿈이 없어도 빠뜨리지 않는다.
        const lines = (rest + (done ? '\n' : text.decode(value, { stream: true }))).split(/\r?\n/)
        rest = lines.pop()!
        for (const data of lines) {
          if (!data.startsWith('data:')) continue
          const payload = JSON.parse(data.slice(5)) as GeminiPayload
          if (payload.error) throw classifyHttpError(payload.error.code ?? 500, payload)
          checkBlocked(payload)
          for (const part of payload.candidates?.[0]?.content?.parts ?? []) {
            if (!part.inlineData?.data) continue
            clearTimeout(timer)
            timer = wait(STALL_MS)
            onSound(decode(part.inlineData.data))
          }
          whole ||= payload.candidates?.[0]?.finishReason === 'STOP'
        }
        if (done) return whole
      }
    } catch (e) {
      if (signal.aborted) throw new GeminiError('aborted')
      if (e instanceof GeminiError) throw e
      throw new GeminiError(timedOut ? 'timeout' : 'network')
    } finally {
      clearTimeout(timer)
      signal.removeEventListener('abort', cancel)
    }
  }
}
