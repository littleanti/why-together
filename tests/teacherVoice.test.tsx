import { act, cleanup, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { KEY_STORAGE } from '../src/ai/keyStore'
import { TeacherVoice, VOICES, VOICE_MODELS, type Line, type Sound } from '../src/ai/tts'
import { App } from '../src/ui/App'
import { pickDeviceVoice, speak } from '../src/voice/speak'

configure({ reactStrictMode: true })

const [LITE, FLASH] = VOICE_MODELS
const LINE: Line = { text: '달을 봤구나.', lang: 'ko', teacher: 'female' }
const data = (value: object) => `data: ${JSON.stringify(value)}\r\n\r\n`
const chunk = (bytes: Uint8Array) => data({ candidates: [{ content: { parts: [{ inlineData: { data: btoa(String.fromCharCode(...bytes)) } }] } }] })
const pcm = (samples: number[]) => new Uint8Array(new Int16Array(samples).buffer)
/** 16비트 PCM 표본 -> 응답 한 조각 */
const event = (samples: number[]) => chunk(pcm(samples))
const STOP = data({ candidates: [{ content: { parts: [{ text: '' }] }, finishReason: 'STOP' }] })
/** 받은 글자를 마음대로 잘라 보낸다. fail이면 다 보낸 뒤 연결이 끊긴다. */
const sse = (text: string, cut = 7, fail = false) => {
  const bytes = new TextEncoder().encode(text)
  let at = 0
  return new Response(new ReadableStream({
    pull(c) {
      if (at < bytes.length) c.enqueue(bytes.slice(at, (at += cut)))
      else if (fail) c.error(new TypeError('cut'))
      else c.close()
    },
  }))
}
/** 시험이 원할 때 조각을 보내는 응답 */
const live = () => {
  let to!: ReadableStreamDefaultController<Uint8Array>
  const response = new Response(new ReadableStream<Uint8Array>({ start(c) { to = c } }))
  return { response, send: (text: string) => to.enqueue(new TextEncoder().encode(text)), close: () => to.close(), fail: () => to.error(new Error('abort')) }
}
const hang = (init: RequestInit) => new Promise<Response>((_, reject) => init.signal!.addEventListener('abort', () => reject(new Error('abort'))))
const failed = (status: number, details: object[] = []) => new Response(JSON.stringify({ error: { code: status, details } }), { status })
const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()
const models = () => fetchMock.mock.calls.map(([url]) => /models\/([^:]+):/.exec(url)![1])
const play = (voice: TeacherVoice, line: Partial<Line> = {}, onSound: (s: Sound) => void = () => {}, signal = new AbortController().signal) =>
  voice.play({ ...LINE, ...line }, Date.now() + 5_000, signal, onSound)

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers() })

describe('선생님 목소리 받기', () => {
  it('조각난 응답에서 소리를 순서대로 꺼내고, 키는 헤더로만 보낸다', async () => {
    fetchMock.mockImplementation(async () => sse(event([0, 16384, -32768]) + event([32767]) + STOP))
    const got: number[] = []
    await play(new TeacherVoice(['my-key']), {}, (s) => got.push(...s))
    expect(got.map((n) => Math.round(n * 100) / 100)).toEqual([0, 0.5, -1, 1])
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).not.toContain('my-key')
    expect(init.headers).toMatchObject({ 'x-goog-api-key': 'my-key' })
    const body = JSON.parse(String(init.body))
    expect(body.contents[0].parts[0].text).toBe(LINE.text)
    expect(body.generationConfig.speechConfig.voiceConfig.voice).toBe(VOICES.female.ko)
  })

  it('표본 가운데에서 잘린 조각도 어긋나지 않는다', async () => {
    const bytes = pcm([16384, -16384, 8192])
    fetchMock.mockImplementation(async () => sse(chunk(bytes.slice(0, 3)) + chunk(bytes.slice(3)) + STOP))
    const got: number[] = []
    await play(new TeacherVoice(['k']), {}, (s) => got.push(...s))
    expect(got).toEqual([0.5, -0.5, 0.25])
  })

  it('같은 말은 다시 부르지 않고, 목소리나 언어가 다르면 부른다', async () => {
    fetchMock.mockImplementation(async () => sse(event([1, 2]) + STOP))
    const voice = new TeacherVoice(['k'])
    const onSound = vi.fn()
    await play(voice, {}, onSound)
    await play(voice, {}, onSound)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(onSound).toHaveBeenCalledTimes(2)
    await play(voice, { teacher: 'male' })
    await play(voice, { lang: 'en' })
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('받는 도중에 다시 들으면 새로 부르지 않고, 온 데까지 들려준 뒤 이어서 들려준다', async () => {
    const stream = live()
    fetchMock.mockResolvedValue(stream.response)
    const voice = new TeacherVoice(['k'])
    const first = new AbortController()
    const before = vi.fn()
    const left = expect(play(voice, {}, before, first.signal)).rejects.toMatchObject({ kind: 'aborted' })
    stream.send(event([1]))
    await waitFor(() => expect(before).toHaveBeenCalledTimes(1))
    first.abort()
    await left

    const after = vi.fn()
    const again = play(voice, {}, after)
    expect(after).toHaveBeenCalledTimes(1)
    stream.send(event([2]) + STOP)
    stream.close()
    await again
    expect(after).toHaveBeenCalledTimes(2)
    expect(before).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('키를 지우면 받던 것을 멈춘다', async () => {
    fetchMock.mockImplementation((_, init) => hang(init))
    const voice = new TeacherVoice(['k'])
    const result = expect(play(voice)).rejects.toMatchObject({ kind: 'aborted' })
    voice.close()
    await result
    expect(fetchMock.mock.calls[0]![1].signal!.aborted).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('한도에 걸리면 다음 모델로 읽고, 쉬는 동안에는 걸린 모델을 부르지 않는다', async () => {
    fetchMock.mockImplementation(async (url) => (url.includes(LITE) ? failed(429) : sse(event([1]) + STOP)))
    const voice = new TeacherVoice(['k'])
    await play(voice)
    await play(voice, { text: '또 다른 말' })
    expect(models()).toEqual([LITE, FLASH, FLASH])
  })

  it('하루 한도를 다 쓰면 한 시간 동안 부르지 않는다', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    fetchMock.mockImplementation(async () => failed(429, [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }, { retryDelay: '20s' }]))
    const voice = new TeacherVoice(['k'])
    const tryOnce = () => expect(play(voice)).rejects.toMatchObject({ kind: 'rate_limit' })
    await tryOnce()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(50 * 60_000)
    await tryOnce()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(11 * 60_000)
    await tryOnce()
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it('앞의 모델이 멈추면 3초 뒤에 다른 모델로 읽고, 다음 말은 기다리지 않는다', async () => {
    vi.useFakeTimers()
    fetchMock.mockImplementation((url, init) => (url.includes(LITE) ? hang(init) : Promise.resolve(sse(event([1]) + STOP))))
    const voice = new TeacherVoice(['a', 'b'])
    const onSound = vi.fn()
    const first = play(voice, {}, onSound)
    await vi.advanceTimersByTimeAsync(3_000)
    await first
    expect(onSound).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(15_000)
    await play(voice, { text: '다음 말' })
    expect(models()).toEqual([LITE, FLASH, FLASH])
  })

  it('소리가 5초 안에 오지 않으면 그만 기다린다', async () => {
    vi.useFakeTimers()
    fetchMock.mockImplementation((_, init) => hang(init))
    const result = expect(play(new TeacherVoice(['a', 'b']))).rejects.toMatchObject({ kind: 'timeout' })
    await vi.advanceTimersByTimeAsync(5_000)
    await result
    expect(models()).toEqual([LITE, FLASH])
  })

  it('소리가 오다가 멈추면 4초 뒤에 그만 기다린다', async () => {
    vi.useFakeTimers()
    const stream = live()
    fetchMock.mockImplementation(async (_, init) => {
      init.signal!.addEventListener('abort', stream.fail)
      return stream.response
    })
    const onSound = vi.fn()
    const settled = vi.fn()
    play(new TeacherVoice(['k']), {}, onSound).catch(settled)
    stream.send(event([1]))
    await vi.advanceTimersByTimeAsync(3_900)
    expect(onSound).toHaveBeenCalledTimes(1)
    expect(settled).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(200)
    expect(settled).toHaveBeenCalledWith(expect.objectContaining({ kind: 'timeout' }))
  })

  it.each([
    ['잘못된 요청', () => failed(400), 'bad_request', [LITE]],
    ['막힌 말', () => sse(data({ promptFeedback: { blockReason: 'SAFETY' } })), 'blocked', [LITE]],
    ['없는 모델', () => failed(404), 'not_found', [LITE, FLASH]],
    ['바쁜 모델', () => failed(503), 'server', [LITE, FLASH]],
  ] as const)('%s은 키마다 되풀이하지 않는다', async (_, response, kind, called) => {
    fetchMock.mockImplementation(async () => response())
    await expect(play(new TeacherVoice(['a', 'b', 'c']))).rejects.toMatchObject({ kind })
    expect(models()).toEqual(called)
  })

  it('막힌 말은 다시 듣기를 눌러도 다시 보내지 않고, 소리 없는 답은 모델마다 한 번만 묻는다', async () => {
    fetchMock.mockImplementation(async () => sse(data({ promptFeedback: { blockReason: 'SAFETY' } })))
    const voice = new TeacherVoice(['a', 'b', 'c'])
    for (let i = 0; i < 3; i++) await expect(play(voice)).rejects.toMatchObject({ kind: 'blocked' })
    expect(models()).toEqual([LITE])
    fetchMock.mockClear()
    fetchMock.mockImplementation(async () => sse(STOP))
    await expect(play(voice, { text: '다른 말' })).rejects.toMatchObject({ kind: 'empty' })
    expect(models()).toEqual([LITE, FLASH])
  })

  it('짧게만 기다린 모델은 쉬게 하지 않는다', async () => {
    vi.useFakeTimers()
    fetchMock.mockImplementation((_, init) => hang(init))
    const voice = new TeacherVoice(['k'])
    const result = expect(voice.play(LINE, Date.now() + 4_000, new AbortController().signal, () => {})).rejects.toMatchObject({ kind: 'timeout' })
    await vi.advanceTimersByTimeAsync(4_000)
    await result
    vi.advanceTimersByTime(15_000)
    fetchMock.mockImplementation(async () => sse(event([1]) + STOP))
    await play(voice)
    expect(models()).toEqual([LITE, FLASH, FLASH])
  })

  it.each([
    ['연결이 끊기면', () => sse(event([1, 2]), 7, true)],
    ['오류가 오면', () => sse(event([1, 2]) + data({ error: { code: 500 } }))],
  ])('읽다가 %s 처음부터 다시 읽지 않고, 끊긴 소리를 남겨 두지 않는다', async (_, response) => {
    fetchMock.mockImplementation(async () => response())
    const voice = new TeacherVoice(['a', 'b'])
    const onSound = vi.fn()
    await expect(play(voice, {}, onSound)).rejects.toThrow()
    expect(onSound).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    fetchMock.mockImplementation(async () => sse(event([3]) + STOP))
    await play(voice)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('끝까지 왔다는 표시가 없으면 들려주되 남겨 두지 않는다', async () => {
    fetchMock.mockImplementation(async () => sse(event([1])))
    const voice = new TeacherVoice(['k'])
    await play(voice)
    await play(voice)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})

describe('기기 목소리 고르기', () => {
  const voices = [
    { name: 'Microsoft Heami - Korean (Korean)', lang: 'ko-KR' },
    { name: 'Microsoft InJoon Online (Natural) - Korean (Korea)', lang: 'ko-KR' },
    { name: 'Microsoft SunHi Online (Natural) - Korean (Korea)', lang: 'ko-KR' },
    { name: 'Google US English', lang: 'en-US' },
    { name: 'Microsoft David - English (United States)', lang: 'en_US' },
  ]
  it.each([['ko', 'female', 2], ['ko', 'male', 1], ['en', 'female', 3], ['en', 'male', 4]] as const)('%s %s', (lang, teacher, i) => {
    expect(pickDeviceVoice(voices, lang, teacher)).toBe(voices[i])
  })
  it('성별을 알 수 없으면 그 언어의 첫 목소리를 쓴다', () => {
    const one = { name: '한국어 대한민국', lang: 'ko_KR' }
    expect(pickDeviceVoice([voices[3]!, one], 'ko', 'male')).toBe(one)
    expect(pickDeviceVoice([], 'ko', 'male')).toBeUndefined()
  })
})

describe('화면에서', () => {
  class FakeSource {
    static live: FakeSource[] = []
    buffer: { duration: number } | null = null
    onended: (() => void) | null = null
    at = -1
    stopped = false
    connect() {}
    start(at: number) { this.at = at; FakeSource.live.push(this) }
    stop() { this.stopped = true }
  }
  class FakeAudioContext {
    static state = 'running'
    /** 켜지는 데 걸리는 시간 */
    static wakeMs = 0
    state = FakeAudioContext.state
    currentTime = 0
    destination = {}
    resume = async () => {
      if (FakeAudioContext.wakeMs) {
        this.state = 'suspended'
        await new Promise((resolve) => setTimeout(resolve, FakeAudioContext.wakeMs))
      }
      this.state = FakeAudioContext.state
    }
    createBuffer = (_: number, length: number, rate: number) => ({ duration: length / rate, copyToChannel() {} })
    createBufferSource = () => new FakeSource()
  }
  class FakeRecognition {
    static live: FakeRecognition[] = []
    onstart: (() => void) | null = null
    onresult: ((e: unknown) => void) | null = null
    onend: (() => void) | null = null
    start() { FakeRecognition.live.push(this) }
    abort() {}
  }
  const hear = (text: string) => act(() => {
    const mic = FakeRecognition.live.at(-1)!
    mic.onstart?.()
    mic.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: text }], { isFinal: true })] })
    mic.onend?.()
  })
  let spoken: string[] = []
  const FIRST = { ko: '달을 봤구나. 집도 따라왔을까?', en: 'You saw the moon. Did the houses follow?' }
  const SECOND = { ko: '그랬구나. 집은 어디로 갔을까?', en: 'I see. Where did the houses go?' }
  let say = FIRST
  const answer = () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ action: 'ask', say, choices: [{ ko: '응', en: 'Yes' }, { ko: '아니', en: 'No' }] }) }] } }] }))
  let voiceReply: () => Response
  const voiceCalls = () => fetchMock.mock.calls.filter(([url]) => url.includes('-tts:')).map(([, init]) => JSON.parse(String(init.body)).generationConfig.speechConfig.voiceConfig.voice)
  const tap = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
  const ask = async () => {
    render(<App />)
    fireEvent.change(screen.getByLabelText('글로 물어보기'), { target: { value: '왜 달이 따라와?' } })
    tap('물어보기')
    await screen.findByText(FIRST.ko)
  }
  const askAloud = async () => {
    render(<App />)
    tap('눌러서 물어보기')
    hear('왜 달이 따라와?')
    await screen.findByText(FIRST.ko)
  }

  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem(KEY_STORAGE, 'k')
    FakeSource.live = []
    FakeRecognition.live = []
    FakeAudioContext.state = 'running'
    FakeAudioContext.wakeMs = 0
    spoken = []
    say = FIRST
    voiceReply = () => sse(event([1, 2, 3]) + event([4, 5]) + STOP, 999)
    fetchMock.mockImplementation(async (url) => (url.includes('-tts:') ? voiceReply() : answer()))
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('ko-KR')
    vi.stubGlobal('scrollTo', () => {})
    vi.stubGlobal('AudioContext', FakeAudioContext)
    vi.stubGlobal('webkitSpeechRecognition', FakeRecognition)
    vi.stubGlobal('speechSynthesis', { speaking: false, getVoices: () => [{ name: 'Heami', lang: 'ko-KR' }], cancel() {}, speak: (u: { text: string }) => { if (u.text.trim()) spoken.push(u.text) } })
    vi.stubGlobal('SpeechSynthesisUtterance', class { volume = 1; constructor(readonly text: string) {} })
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false }
  })

  it('소리를 이어서 재생하고, 마지막 소리가 끝난 뒤에 한 번만 마이크를 켠다', async () => {
    await askAloud()
    await waitFor(() => expect(FakeSource.live).toHaveLength(2))
    const [a, b] = FakeSource.live as [FakeSource, FakeSource]
    expect(b.at).toBeCloseTo(a.at + a.buffer!.duration, 6)
    await act(async () => {})
    expect(FakeRecognition.live).toHaveLength(1)
    act(() => a.onended?.())
    expect(FakeRecognition.live).toHaveLength(1)
    expect(screen.getByRole('button', { name: '선생님이 말하고 있어요' })).toBeTruthy()
    act(() => b.onended?.())
    expect(FakeRecognition.live).toHaveLength(2)
    expect(spoken).toEqual([])
    expect(voiceCalls()).toEqual([VOICES.female.ko])
  })

  it('끝났다는 이벤트가 오지 않으면, 남은 소리를 멈춘 뒤에 마이크를 켠다', async () => {
    await askAloud()
    await waitFor(() => expect(FakeSource.live).toHaveLength(2))
    await waitFor(() => expect(FakeRecognition.live).toHaveLength(2), { timeout: 2_500 })
    expect(FakeSource.live.every((source) => source.stopped)).toBe(true)
  })

  it('다시 듣기는 여러 번 눌러도 새로 부르지 않고, 앞의 소리를 멈춘다', async () => {
    await ask()
    await waitFor(() => expect(FakeSource.live).toHaveLength(2))
    tap('다시 듣기')
    tap('다시 듣기')
    await waitFor(() => expect(FakeSource.live.filter((source) => !source.stopped)).toHaveLength(2))
    expect(FakeSource.live.slice(0, 2).every((source) => source.stopped)).toBe(true)
    expect(voiceCalls()).toHaveLength(1)
  })

  it('남자 선생님을 고르면 그 뒤로 남자 목소리로 읽고, 읽던 말은 저절로 다시 읽지 않는다', async () => {
    await ask()
    await waitFor(() => expect(FakeSource.live).toHaveLength(2))
    tap('보호자 설정')
    expect(FakeSource.live.every((source) => source.stopped)).toBe(true)
    const dialog = within(screen.getByRole('dialog', { hidden: true }))
    fireEvent.click(dialog.getByLabelText('남자 선생님'))
    fireEvent.click(dialog.getByText('닫기'))
    // jsdom의 대화상자는 닫힘 이벤트를 보내지 않는다.
    if (screen.queryByRole('dialog', { hidden: true })) fireEvent(screen.getByRole('dialog', { hidden: true }), new Event('close'))
    await act(async () => {})
    expect(voiceCalls()).toEqual([VOICES.female.ko])
    tap('다시 듣기')
    await waitFor(() => expect(voiceCalls()).toEqual([VOICES.female.ko, VOICES.male.ko]))
  })

  it.each([
    ['한도를 넘으면', () => { voiceReply = () => failed(429) }],
    ['소리를 켤 수 없으면', () => { FakeAudioContext.state = 'suspended' }],
  ])('%s 기기 목소리로 읽고 알린다', async (_, prepare) => {
    prepare()
    await ask()
    await waitFor(() => expect(spoken).toEqual([FIRST.ko]), { timeout: 2_000 })
    expect(screen.getByText(/이 기기의 목소리로 읽어요/)).toBeTruthy()
    expect(FakeSource.live).toHaveLength(0)
  })

  it('소리를 켜는 데 걸린 시간까지 합쳐 5초 안에 기기 목소리로 넘어간다', async () => {
    vi.useFakeTimers()
    FakeAudioContext.wakeMs = 900
    fetchMock.mockImplementation((_, init) => hang(init))
    const by = vi.fn()
    const stop = speak(LINE, new TeacherVoice(['k']), by, () => {})
    await vi.advanceTimersByTimeAsync(4_900)
    expect(by).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(150)
    expect(by).toHaveBeenCalledWith('device')
    stop()
  })

  it('기기 목소리도 없으면 알리고, 다시 듣기는 남겨 둔다', async () => {
    voiceReply = () => failed(429)
    vi.stubGlobal('speechSynthesis', undefined)
    await ask()
    await screen.findByText(/지금은 소리로 읽을 수 없어요/)
    expect(screen.getByRole('button', { name: '다시 듣기' })).toBeTruthy()
  })

  it('iPhone에서는 읽는 동안에만 재생용으로 바꾸고, 듣기 전에 되돌린다', async () => {
    const session = { type: 'auto' }
    vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { audioSession: session }))
    await askAloud()
    await waitFor(() => expect(FakeSource.live).toHaveLength(2))
    expect(session.type).toBe('playback')
    let whenListening = ''
    vi.spyOn(FakeRecognition.prototype, 'start').mockImplementation(() => { whenListening = session.type })
    act(() => FakeSource.live.forEach((source) => source.onended?.()))
    expect(whenListening).toBe('auto')
  })

  it('소리를 끄면 읽지 않고 바로 듣는다', async () => {
    await askAloud()
    await waitFor(() => expect(FakeSource.live).toHaveLength(2))
    tap('소리 끄기')
    expect(FakeSource.live.every((source) => source.stopped)).toBe(true)
    say = SECOND
    hear('응')
    await screen.findByText(SECOND.ko)
    await act(async () => {})
    expect(FakeSource.live).toHaveLength(2)
    expect(voiceCalls()).toHaveLength(1)
    expect(FakeRecognition.live).toHaveLength(3)
  })

  it('키가 없어도 미리 들을 수 있다', async () => {
    localStorage.clear()
    const played: string[] = []
    vi.stubGlobal('Audio', class { constructor(readonly src: string) {} async play() { played.push(this.src) } pause() {} })
    render(<App />)
    tap('보호자 설정')
    const dialog = within(screen.getByRole('dialog', { hidden: true }))
    fireEvent.click(dialog.getByRole('button', { name: '남자 선생님 목소리 미리 듣기', hidden: true }))
    expect(played).toEqual([expect.stringMatching(/voices\/ko-male\.mp3$/)])
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('미리 듣는 중에 탭을 가리면 멈추고, 실패했다고 하지 않는다', async () => {
    let interrupt = () => {}
    vi.stubGlobal('Audio', class {
      play() { return new Promise<void>((_, reject) => { interrupt = () => reject(new Error('interrupted')) }) }
      pause() { interrupt() }
    })
    const paused = vi.fn()
    render(<App />)
    tap('보호자 설정')
    const dialog = within(screen.getByRole('dialog', { hidden: true }))
    fireEvent.click(dialog.getByRole('button', { name: '여자 선생님 목소리 미리 듣기', hidden: true }))
    const real = interrupt
    interrupt = () => { paused(); real() }
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')))
    expect(paused).toHaveBeenCalledTimes(1)
    expect(dialog.queryByText(/소리를 재생하지 못했어요/)).toBeNull()
  })
})
