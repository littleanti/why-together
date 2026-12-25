import { act, cleanup, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { KEY_STORAGE } from '../src/ai/keyStore'
import { App } from '../src/ui/App'

configure({ reactStrictMode: true })

/** 브라우저의 음성 인식을 흉내 낸다. */
class FakeRecognition {
  static live: FakeRecognition[] = []
  static get last() { return this.live[this.live.length - 1]! }
  lang = ''
  aborted = false
  onstart: (() => void) | null = null
  onresult: ((e: unknown) => void) | null = null
  onerror: ((e: { error: string }) => void) | null = null
  onend: (() => void) | null = null
  start() { FakeRecognition.live.push(this) }
  abort() { this.aborted = true }
  hear(text: string, isFinal = true) {
    this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: text }], { isFinal })] })
    if (isFinal) this.onend?.()
  }
}
class FakeUtterance {
  lang = ''
  volume = 1
  onend: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor(readonly text: string) {}
}
let spoken: FakeUtterance[] = []
const synth = {
  speaking: false,
  getVoices: () => [{ lang: 'ko-KR' }, { lang: 'en-US' }],
  speak: (u: FakeUtterance) => { if (u.volume) spoken.push(u) },
  cancel: vi.fn(),
}
const lastSpoken = () => spoken[spoken.length - 1]!

const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()
const reply = (value: object) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }] }))
const ASK = {
  action: 'ask',
  say: { ko: '달을 봤구나. 집도 우리를 따라왔을까?', en: 'You saw the moon. Did the houses follow us too?' },
  choices: [{ ko: '따라왔어', en: 'They did' }, { ko: '뒤로 갔어', en: 'They went back' }],
}
const CLOSE = { action: 'close', say: { ko: '달은 아주 멀리 있어서 따라오는 것처럼 보여.', en: 'The moon is so far away that it seems to follow us.' }, choices: [] }

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(KEY_STORAGE, 'saved-key')
  FakeRecognition.live = []
  spoken = []
  fetchMock.mockReset()
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('ko-KR')
  vi.stubGlobal('scrollTo', () => {})
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('webkitSpeechRecognition', FakeRecognition)
  vi.stubGlobal('speechSynthesis', synth)
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false }
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const heading = () => screen.getByRole('heading', { level: 1 }).textContent
const hear = (text: string, isFinal = true) => act(() => FakeRecognition.last.hear(text, isFinal))
/** StrictMode는 효과를 두 번 실행하므로, 취소되지 않은 요청의 본문만 본다. */
const sent = () => fetchMock.mock.calls.filter(([, init]) => !init.signal!.aborted).map(([, init]) => JSON.parse(JSON.parse(String(init.body)).contents[0].parts[0].text))

const askAloud = async (question = '왜 달이 우리를 따라와?') => {
  fetchMock.mockImplementation(async () => reply(ASK))
  render(<App />)
  tap('눌러서 물어보기')
  act(() => FakeRecognition.last.onstart?.())
  hear(question)
  await screen.findByRole('button', { name: '선생님이 말하고 있어요' })
  expect(heading()).toBe(ASK.say.ko)
}

describe('음성 대화', () => {
  it('아무 질문이나 말로 묻고, 대답을 소리로 듣고, 이어서 말한다', async () => {
    render(<App />)
    expect(FakeRecognition.live).toHaveLength(0)
    tap('눌러서 물어보기')
    expect(screen.getByRole('button', { name: '마이크를 켜고 있어요' })).toBeTruthy()
    act(() => FakeRecognition.last.onstart?.())
    expect(screen.getByRole('button', { name: '듣고 있어요. 말해 봐!' })).toBeTruthy()
    hear('왜 달이', false)
    expect(screen.getByText('왜 달이')).toBeTruthy()

    fetchMock.mockImplementation(async () => reply(ASK))
    hear('왜 달이 우리를 따라와?')
    await waitFor(() => expect(heading()).toBe(ASK.say.ko))
    expect(lastSpoken()).toMatchObject({ text: ASK.say.ko, lang: 'ko-KR' })

    // 읽는 동안에는 듣지 않고, 다 읽으면 저절로 듣는다.
    const before = FakeRecognition.live.length
    act(() => lastSpoken().onend?.())
    expect(FakeRecognition.live).toHaveLength(before + 1)

    fetchMock.mockImplementation(async () => reply(CLOSE))
    hear('뒤로 갔어')
    await waitFor(() => expect(heading()).toBe(CLOSE.say.ko))
    expect(sent().at(-1)).toMatchObject({ question: '왜 달이 우리를 따라와?', child: '뒤로 갔어', history: [{ teacher: ASK.say.ko }] })
    act(() => lastSpoken().onend?.())
    expect(FakeRecognition.live).toHaveLength(before + 1)
    expect(localStorage).toHaveLength(1)
  })

  it('언어를 바꾸면 다시 부르지 않고 같은 말을 다른 목소리로 읽는다', async () => {
    await askAloud()
    const calls = fetchMock.mock.calls.length
    tap('Switch to English')
    expect(heading()).toBe(ASK.say.en)
    expect(lastSpoken()).toMatchObject({ text: ASK.say.en, lang: 'en-US' })
    expect(fetchMock).toHaveBeenCalledTimes(calls)
    act(() => lastSpoken().onend?.())
    expect(FakeRecognition.last.lang).toBe('en-US')
  })

  it('말하는 중에 마이크를 누르면 읽기를 멈추고 한 번만 듣기 시작한다', async () => {
    await askAloud()
    const before = FakeRecognition.live.length
    const reading = lastSpoken()
    tap('선생님이 말하고 있어요')
    act(() => reading.onerror?.())
    expect(FakeRecognition.live).toHaveLength(before + 1)
    expect(FakeRecognition.last.aborted).toBe(false)
  })

  it('그만이라고 하면 AI를 부르지 않고 끝낸다', async () => {
    await askAloud()
    const calls = fetchMock.mock.calls.length
    act(() => lastSpoken().onend?.())
    hear('이제 그만할래')
    expect(heading()).toBe('여기서 마칠게요.')
    expect(fetchMock).toHaveBeenCalledTimes(calls)
  })

  it('위험한 말은 보내지 않고 안전 안내로 가며, 뒤로 가도 대화가 없다', async () => {
    await askAloud()
    const calls = fetchMock.mock.calls.length
    act(() => lastSpoken().onend?.())
    hear('콘센트에 손 넣어 볼래')
    expect(heading()).toMatch(/직접 해 보지 말고/)
    expect(fetchMock).toHaveBeenCalledTimes(calls)
    act(() => history.back())
    await waitFor(() => expect(heading()).toBe('무엇이 궁금해?'))
  })

  it('개인정보는 보내지 않고 다시 말하게 한다', async () => {
    await askAloud()
    const calls = fetchMock.mock.calls.length
    act(() => lastSpoken().onend?.())
    hear('내 이름은 민수야')
    expect(screen.getByText(/이름이나 연락처는 빼고/)).toBeTruthy()
    expect(document.body.textContent).not.toContain('민수')
    expect(fetchMock).toHaveBeenCalledTimes(calls)
  })

  it('마이크가 막히거나 못 들으면 알리고, 글로 이어 갈 수 있다', async () => {
    render(<App />)
    tap('눌러서 물어보기')
    act(() => FakeRecognition.last.onerror?.({ error: 'not-allowed' }))
    expect(screen.getByText(/마이크를 쓸 수 없어요/)).toBeTruthy()
    tap('눌러서 물어보기')
    act(() => FakeRecognition.last.onend?.())
    expect(screen.getByText(/잘 못 들었어요/)).toBeTruthy()

    fetchMock.mockImplementation(async () => reply(ASK))
    fireEvent.change(screen.getByLabelText('글로 물어보기'), { target: { value: '왜 달이 따라와?' } })
    tap('물어보기')
    await waitFor(() => expect(heading()).toBe(ASK.say.ko))
    // 글로 물었으면 마이크가 저절로 켜지지 않는다.
    const before = FakeRecognition.live.length
    act(() => lastSpoken().onend?.())
    expect(FakeRecognition.live).toHaveLength(before)
    tap('뒤로 갔어')
    await waitFor(() => expect(sent().at(-1)).toMatchObject({ child: '뒤로 갔어' }))
  })

  it('음성을 모르는 브라우저에서도 글로 묻고 답한다', async () => {
    vi.stubGlobal('webkitSpeechRecognition', undefined)
    vi.stubGlobal('speechSynthesis', undefined)
    fetchMock.mockImplementation(async () => reply(ASK))
    render(<App />)
    expect(screen.getByText(/음성 입력을 지원하지 않아요/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText('글로 물어보기'), { target: { value: '왜 달이 따라와?' } })
    tap('물어보기')
    await waitFor(() => expect(heading()).toBe(ASK.say.ko))
    expect(screen.getByRole('button', { name: '뒤로 갔어' })).toBeTruthy()
  })

  it('읽는 중에 보기를 누르면 읽기를 멈추고, 생각하는 동안 마이크가 켜지지 않는다', async () => {
    await askAloud()
    const before = FakeRecognition.live.length
    const reading = lastSpoken()
    fetchMock.mockImplementation(() => new Promise(() => {}))
    tap('뒤로 갔어')
    act(() => reading.onend?.())
    expect(FakeRecognition.live).toHaveLength(before)
    tap('소리 끄기')
    tap('Switch to English')
    expect(FakeRecognition.live).toHaveLength(before)
  })

  it('듣는 중에 다시 듣기를 누르면 듣기를 멈추고, 다 읽은 뒤에 듣는다', async () => {
    await askAloud()
    act(() => lastSpoken().onend?.())
    const listening = FakeRecognition.last
    const before = FakeRecognition.live.length
    tap('다시 듣기')
    expect(listening.aborted).toBe(true)
    expect(FakeRecognition.live).toHaveLength(before)
    act(() => lastSpoken().onend?.())
    expect(FakeRecognition.live).toHaveLength(before + 1)
  })

  it('AI가 준 보기는 ‘그만’처럼 들려도 대답으로 보낸다', async () => {
    fetchMock.mockImplementation(async () => reply({ ...ASK, choices: [{ ko: '그만', en: 'Stop' }, { ko: '계속', en: 'Go on' }] }))
    render(<App />)
    tap('눌러서 물어보기')
    hear('왜 신호등은 빨간색이야?')
    fireEvent.click(await screen.findByRole('button', { name: '그만' }))
    await waitFor(() => expect(sent().at(-1)).toMatchObject({ child: '그만' }))
  })

  it('적기 시작하면 읽기가 끝나도 마이크가 켜지지 않는다', async () => {
    await askAloud()
    const before = FakeRecognition.live.length
    fireEvent.focus(screen.getByLabelText('글로 대답하기'))
    act(() => lastSpoken().onend?.())
    expect(FakeRecognition.live).toHaveLength(before)
  })

  it('설정을 열면 첫 화면의 마이크가 꺼지고, 그동안 온 대답은 읽지 않는다', async () => {
    let answer: (r: Response) => void = () => {}
    fetchMock.mockImplementation(() => new Promise((resolve) => { answer = resolve }))
    render(<App />)
    tap('눌러서 물어보기')
    tap('보호자 설정')
    expect(FakeRecognition.last.aborted).toBe(true)
    fireEvent.click(screen.getByText('닫기'))
    tap('눌러서 물어보기')
    hear('왜 달이 따라와?')
    tap('보호자 설정')
    await act(async () => answer(reply(ASK)))
    await waitFor(() => expect(screen.getByText(ASK.say.ko)).toBeTruthy())
    expect(spoken).toHaveLength(0)
  })

  it('화면을 떠나거나 설정을 열면 듣기를 멈춘다', async () => {
    await askAloud()
    act(() => lastSpoken().onend?.())
    const listening = FakeRecognition.last
    tap('보호자 설정')
    expect(listening.aborted).toBe(true)
  })

  it('실패하면 까닭을 알리고 다시 시도한다', async () => {
    fetchMock.mockImplementation(async () => new Response('{}', { status: 429 }))
    render(<App />)
    tap('눌러서 물어보기')
    hear('왜 달이 따라와?')
    await waitFor(() => expect(screen.getByText(/사용 한도를 넘었어요/)).toBeTruthy())
    fetchMock.mockImplementation(async () => reply(ASK))
    tap('다시 시도')
    await waitFor(() => expect(heading()).toBe(ASK.say.ko))
  })
})

describe('Gemini 키', () => {
  const dialog = () => within(screen.getByRole('dialog', { hidden: true }))
  const enter = (value: string) => fireEvent.change(dialog().getByLabelText('Gemini API 키'), { target: { value } })
  const use = () => dialog().getByRole<HTMLButtonElement>('button', { name: '키 확인하고 쓰기', hidden: true })
  const consent = () => fireEvent.click(dialog().getByLabelText(/만 18세 이상/))
  const start = () => {
    localStorage.clear()
    render(<App />)
    expect(screen.queryByRole('button', { name: '눌러서 물어보기' })).toBeNull()
    tap('키 넣기')
  }

  it('경고를 보여 주고, 동의하고 확인된 키만 쓰며, 고르지 않으면 저장하지 않는다', async () => {
    fetchMock.mockImplementation(async () => new Response('{}'))
    start()
    expect(dialog().getByText(/암호화되지 않은 채 이 브라우저\(localStorage\)에 남아요/)).toBeTruthy()
    enter('my-key')
    expect(use().disabled).toBe(true)
    consent()
    fireEvent.click(use())
    await waitFor(() => expect(dialog().getByText(/이 탭에서만 쓰고 있어요/)).toBeTruthy())
    expect(fetchMock.mock.calls[0]![0]).not.toContain('my-key')
    expect(localStorage).toHaveLength(0)
    expect(document.body.innerHTML).not.toContain('my-key')
    expect(screen.getByRole('button', { name: '눌러서 물어보기', hidden: true })).toBeTruthy()
  })

  it('저장을 고르면 저장하고, 지우기와 모두 지우기로 사라진다', async () => {
    fetchMock.mockImplementation(async () => new Response('{}'))
    start()
    for (const remove of [['키 지우기'], ['모두 지우기', '지우기']]) {
      enter('my-key')
      fireEvent.click(dialog().getByLabelText(/이 브라우저에 키 저장하기/))
      consent()
      fireEvent.click(use())
      await waitFor(() => expect(localStorage.getItem(KEY_STORAGE)).toBe('my-key'))
      for (const name of remove) fireEvent.click(dialog().getByText(name))
      expect(localStorage.getItem(KEY_STORAGE)).toBeNull()
      expect(dialog().getByLabelText<HTMLInputElement>('Gemini API 키').value).toBe('')
    }
  })

  it('확인 중에 모두 지우면 그 키를 저장하지 않는다', async () => {
    let answer: (r: Response) => void = () => {}
    fetchMock.mockImplementation(() => new Promise((resolve) => { answer = resolve }))
    start()
    enter('my-key')
    fireEvent.click(dialog().getByLabelText(/이 브라우저에 키 저장하기/))
    consent()
    fireEvent.click(use())
    fireEvent.click(dialog().getByText('모두 지우기'))
    fireEvent.click(dialog().getByText('지우기'))
    await act(async () => answer(new Response('{}')))
    expect(localStorage).toHaveLength(0)
    expect(dialog().getByLabelText<HTMLInputElement>('Gemini API 키').value).toBe('')
  })

  it('틀린 키는 받아들이지 않는다', async () => {
    fetchMock.mockImplementation(async () => new Response(JSON.stringify({ error: { message: 'API key not valid' } }), { status: 400 }))
    start()
    enter('wrong')
    consent()
    fireEvent.click(use())
    await waitFor(() => expect(dialog().getByText(/이 키는 쓸 수 없어요/)).toBeTruthy())
    expect(screen.queryByRole('button', { name: '눌러서 물어보기', hidden: true })).toBeNull()
  })

  it('다른 탭에서 지우면 이 탭에서도 지운다', () => {
    render(<App />)
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: KEY_STORAGE, newValue: null })))
    expect(screen.getByRole('button', { name: '키 넣기' })).toBeTruthy()
  })
})
