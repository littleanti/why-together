import { SAMPLE_RATE, type Sound } from '../ai/tts'

/** 조각이 늦게 와도 끊기지 않게 조금 늦춰 시작한다. */
const LEAD_S = 0.12
const RESUME_MS = 1_000

let context: AudioContext | null = null

export const canPlay = () => typeof AudioContext !== 'undefined'

/** iPhone의 무음 모드에서도 들리게 한다. 듣기를 방해하지 않도록 읽는 동안에만 바꾼다. 모르는 브라우저에서는 아무 일도 없다. */
function setSession(type: 'playback' | 'auto'): void {
  const session = (navigator as { audioSession?: { type: string } }).audioSession
  if (session) session.type = type
}

/** 누른 순간에 불러 두면 나중에 저절로 소리를 낼 수 있다. */
export function unlockPlayer(): void {
  if (!canPlay()) return
  context ??= new AudioContext({ sampleRate: SAMPLE_RATE })
  void context.resume().catch(() => {})
}

/** 소리 조각을 이어서 재생한다. 소리를 낼 수 없는 상태면 null */
export async function openPlayer() {
  unlockPlayer()
  const ctx = context
  if (!ctx) return null
  if (ctx.state !== 'running') {
    // 마이크를 쓴 뒤에는 멈춰 있을 수 있다. 끝내 켜지지 않는 브라우저에서 기다리지 않는다.
    await Promise.race([ctx.resume().catch(() => {}), new Promise((resolve) => setTimeout(resolve, RESUME_MS))])
    if ((ctx.state as AudioContextState) !== 'running') return null
  }
  const playing = new Set<AudioBufferSourceNode>()
  let endsAt = 0
  let onEnd: (() => void) | null = null
  let limit: ReturnType<typeof setTimeout> | undefined

  const stop = () => {
    clearTimeout(limit)
    onEnd = null
    for (const source of playing) {
      source.onended = null
      source.stop()
    }
    playing.clear()
    setSession('auto')
  }
  /** 남은 소리를 모두 멈춘 뒤에 알린다. 멈춰 있던 소리가 나중에 마이크로 들어가지 않게 한다. */
  const settle = () => {
    const done = onEnd
    if (!done) return
    stop()
    done()
  }
  return {
    add(sound: Sound) {
      if (sound.length === 0) return
      if (playing.size === 0) setSession('playback')
      const buffer = ctx.createBuffer(1, sound.length, SAMPLE_RATE)
      buffer.copyToChannel(sound, 0)
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.connect(ctx.destination)
      const at = endsAt > ctx.currentTime ? endsAt : ctx.currentTime + LEAD_S
      source.start(at)
      endsAt = at + buffer.duration
      playing.add(source)
      source.onended = () => {
        playing.delete(source)
        if (playing.size === 0) settle()
      }
    },
    /** 더 올 소리가 없다. 다 재생하면 done을 한 번 부른다. */
    finish(done: () => void) {
      onEnd = done
      if (playing.size === 0) return settle()
      // 끝났다는 이벤트가 오지 않아도 대화가 멈추지 않게 한다.
      limit = setTimeout(settle, (endsAt - ctx.currentTime) * 1_000 + 1_500)
    },
    stop,
  }
}
