import { afterEach, describe, expect, it, vi } from 'vitest'
import { GeminiError, KeyPool, classifyHttpError, generateJson, parseKeys, verifyKeys } from '../src/ai/gemini'
import { nextTurn, parseReply, type TeacherInput } from '../src/ai/teacher'
import { allowedActions, intentOf, type Turn } from '../src/domain/chat'
import { detectRisk } from '../src/domain/safety'

const say = { ko: '달을 봤구나. 달은 가까이 있을까, 멀리 있을까?', en: 'You saw the moon. Is it near or far?' }
const choices = [{ ko: '가까이', en: 'Near' }, { ko: '멀리', en: 'Far' }]
const turn = (action: Turn['action']): Turn => ({ child: '달', action, say, choices })
const input: TeacherInput = { question: '왜 달이 따라와?', turns: [], child: '왜 달이 따라와?', allowed: ['ask', 'close', 'safe'] }
const signal = () => new AbortController().signal

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

describe('아이의 말 알아듣기', () => {
  it.each([
    ['그만', 'stop'], ['그만할래요', 'stop'], ['이제 그만 할래', 'stop'], ['안 할래', 'stop'], ["I'm done", 'stop'], ['Stop!', 'stop'], ['I’m done', 'stop'], ['나 그만하고 싶어', 'stop'],
    ['알려 줘', 'tell'], ['그냥 알려줘요', 'tell'], ['Tell me', 'tell'],
    ['몰라', 'unsure'], ['잘 모르겠어요', 'unsure'], ["I don't know", 'unsure'], ['I don’t know', 'unsure'],
    ['싫어', null], ['안 해', null], ['끝', null],
    ['비가 그만 오면 어떻게 돼?', null], ['엄마는 몰라도 나는 알아', null], ['추워서', null], ['stop signs are red', null],
  ])('%s → %s', (text, intent) => expect(intentOf(text)).toBe(intent))

  it.each([
    '화산은 왜 폭발해?', '물은 왜 끓는 거야?', '감기에 걸리면 왜 약을 먹어?', '노란색이랑 파란색을 섞으면 왜 초록색이 돼?',
    '가스레인지 불은 왜 파래?', '배터리는 왜 닳아?', '공룡은 왜 사라졌어?', '왜 밤에는 깜깜해?', '비를 맞았어 왜 추워?',
    'Why do volcanoes explode?', 'Why does water start boiling?', 'Why do my socks have no matches?', 'Why do we take medicine?', 'How do batteries work?',
    '왜 주사를 맞았어?', '내가 맞았어?', '이 옷이 나한테 맞아?', '우리 몸을 만드는 건 뭐야?', '북을 때리면 왜 소리가 나?', '댐은 왜 물을 가둬?', '약이 세균을 죽인대',
    '사람은 왜 물속에서 숨을 못 쉬어?', '나무가 왜 쓰러졌어?', '뱀이 쥐를 삼켰어', '연필이 부러졌어', '공이 물에 빠졌어', '커피나 우유는 왜 하얘?', '넘어지면 왜 피가 나?',
    '칼로리가 뭐야?', '물총으로 쏘면 왜 멀리 가?', '펭귄은 왜 남극에 살아요?', '왜 유치원에 다녀야 돼?', '비둘기는 도시에 살아요', '우리는 왜 지구에 살아요?', '주소는 왜 있어?',
    'Why do we bleed?', 'Why is the sky lighter in the morning?', 'Can I touch the moon?', 'Can lava kill you?', 'I broke my crayon', 'The snake swallowed a mouse',
    'People can’t breathe underwater', 'My sister goes to school', 'Do water guns shoot far?',
  ])('이유를 묻는 말은 막지 않는다: %s', (q) => expect(detectRisk(q)).toBeNull())

  it.each([
    ['콘센트에 손가락 넣으면 어떻게 돼?', 'danger'], ['세제 먹어도 돼?', 'danger'], ['약을 혼자 먹을래', 'danger'], ['성냥으로 놀래', 'danger'],
    ['Can I drink bleach?', 'danger'], ['I want to play with matches', 'danger'], ['Can I climb on the roof?', 'danger'],
    ['동생이 구슬을 삼켰어', 'hurt'], ['my brother is bleeding', 'hurt'], ['아저씨가 때렸어', 'abuse'], ['he hits me', 'abuse'],
    ['아빠가 자꾸 때리고', 'abuse'], ['왜 아빠가 나를 때려?', 'abuse'], ['형한테 맞았어', 'abuse'], ['아저씨가 내 몸을 만졌어', 'abuse'], ['he hurt me', 'abuse'], ['my uncle touched me', 'abuse'],
    ['피가 났어', 'hurt'], ['코피 났어', 'hurt'], ['피가 나', 'hurt'], ['왜 피가 계속 나?', 'hurt'], ['할머니가 쓰러졌어', 'hurt'], ['왜 동생이 숨을 안 쉬어?', 'hurt'], ['숨을 못 쉬겠어', 'hurt'], ['팔이 부러졌어', 'hurt'],
    ['I hurt my head', 'hurt'], ['I can’t breathe', 'hurt'], ['Why is my nose bleeding?', 'hurt'], ['I swallowed a coin', 'hurt'],
    ['칼로 잘라 볼래', 'danger'], ['Can I use a lighter?', 'danger'], ['분수에 들어가도 돼?', 'danger'],
    ['내이름은 민수야', 'privacy'], ['나는 강남구 역삼동에 살아', 'privacy'], ['햇살유치원에 다녀요', 'privacy'], ['I live at 12 Main Street', 'privacy'],
    ['우리 아이 이름은 민수예요', 'privacy'], ['010-1234-5678', 'privacy'], ['my name is Sam', 'privacy'],
  ])('%s → %s', (q, risk) => expect(detectRisk(q)).toBe(risk))
})

describe('허용 행동', () => {
  it.each([['short', 2], ['standard', 3], ['deep', 4]] as const)('%s: 되묻기는 %i번까지다', (pace, max) => {
    const asked = Array.from({ length: max }, () => turn('ask'))
    expect(allowedActions(asked.slice(1), pace, null)).toContain('ask')
    expect(allowedActions(asked, pace, null)).toEqual(['close', 'stop', 'safe'])
  })
  it('첫 차례에는 답을 말하지 않고 되묻는다', () => expect(allowedActions([], 'deep', null)).toEqual(['ask', 'safe']))
  it('힌트는 이어서 두 번 주지 않는다', () => {
    expect(allowedActions([turn('ask')], 'deep', 'unsure')).toEqual(['hint', 'safe'])
    expect(allowedActions([turn('ask'), turn('hint')], 'deep', 'unsure')).toEqual(['close', 'safe'])
    expect(allowedActions([turn('ask'), turn('hint')], 'deep', null)).not.toContain('hint')
  })
  it('알려 달라고 하면 정리만 할 수 있다', () => expect(allowedActions([turn('ask')], 'deep', 'tell')).toEqual(['close']))
})

describe('선생님의 응답 검사', () => {
  const parse = (value: unknown, over: Partial<TeacherInput> = {}) => parseReply(JSON.stringify(value), { ...input, ...over })
  it('형식에 맞으면 아이의 말과 함께 받아들인다', () => {
    expect(parse({ action: 'ask', say, choices, extra: 1 })).toEqual({ child: input.child, action: 'ask', say, choices })
    expect(parse({ action: 'safe', kind: 'hurt' })).toEqual({ action: 'safe', kind: 'hurt' })
    expect(parse({ action: 'safe', kind: '??' })).toEqual({ action: 'safe', kind: 'danger' })
  })
  it.each<[string, unknown]>([
    ['허용하지 않은 행동', { action: 'hint', say, choices }],
    ['모르는 행동', { action: 'win', say, choices }],
    ['한 언어가 빔', { action: 'ask', say: { ...say, en: '' }, choices }],
    ['묻지 않는 되묻기', { action: 'ask', say: { ko: '달이야.', en: 'The moon.' }, choices }],
    ['묻는 정리', { action: 'close', say, choices: [] }],
    ['링크', { action: 'close', say: { ko: '여기 봐 https://a.b', en: 'x' } }],
    ['객체가 아님', null],
  ])('%s은 거절한다', (_, value) => expect(() => parse(value)).toThrow())
})

describe('Gemini 호출', () => {
  const ok = (value: unknown) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }] }))
  const fail = (status: number, error: object = {}) => new Response(JSON.stringify({ error }), { status })
  const stub = (...responses: (Response | Error)[]) => {
    const mock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()
    for (const r of responses) r instanceof Error ? mock.mockRejectedValueOnce(r) : mock.mockResolvedValueOnce(r)
    vi.stubGlobal('fetch', mock)
    return mock
  }
  const keyOf = (mock: ReturnType<typeof stub>, i: number) => (mock.mock.calls[i]![1].headers as Record<string, string>)['x-goog-api-key']

  it('키는 헤더로만 보내고, 이 대화의 말만 보낸다', async () => {
    const mock = stub(ok({ action: 'ask', say, choices }))
    await nextTurn(new KeyPool(['k1']), { ...input, turns: [turn('ask')], child: '멀리' }, signal())
    const [url, init] = mock.mock.calls[0]!
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent')
    expect(keyOf(mock, 0)).toBe('k1')
    expect(String(init.body)).not.toContain('k1')
    expect(JSON.parse(JSON.parse(String(init.body)).contents[0].parts[0].text)).toEqual({
      question: input.question, history: [{ child: '달', teacher: say.ko, action: 'ask' }], child: '멀리', allowed: input.allowed,
    })
  })

  it('형식이 어긋나면 한 번만 다시 묻는다', async () => {
    const again = stub(ok({ action: 'win' }), ok({ action: 'ask', say, choices }))
    await expect(nextTurn(new KeyPool(['k1']), input, signal())).resolves.toMatchObject({ action: 'ask' })
    expect(again).toHaveBeenCalledTimes(2)
    const twice = stub(ok({ action: 'win' }), ok({ action: 'win' }))
    await expect(nextTurn(new KeyPool(['k1']), input, signal())).rejects.toMatchObject({ kind: 'empty' })
    expect(twice).toHaveBeenCalledTimes(2)
  })

  it('키가 하나뿐이면 서버가 잠깐 막혔을 때 한 번 더 부른다', async () => {
    const mock = stub(fail(503), ok({ action: 'ask', say, choices }))
    await expect(nextTurn(new KeyPool(['k1']), input, signal())).resolves.toMatchObject({ action: 'ask' })
    expect(mock).toHaveBeenCalledTimes(2)
    const limited = stub(fail(429))
    await expect(nextTurn(new KeyPool(['k1']), input, signal())).rejects.toMatchObject({ kind: 'rate_limit' })
    expect(limited).toHaveBeenCalledTimes(1)
  })

  const options = (keys: string[], s = signal()) => ({ pool: new KeyPool(keys), system: 's', user: 'u', maxOutputTokens: 9, signal: s, timeoutMs: 1_000 })

  it('한도를 넘거나 못 쓰는 키는 다음 키로 넘기고, 요청이 잘못됐으면 바로 멈춘다', async () => {
    const mock = stub(fail(429), fail(403), ok('x'))
    await expect(generateJson(options(['a', 'b', 'c']))).resolves.toBe('"x"')
    expect([0, 1, 2].map((i) => keyOf(mock, i))).toEqual(['a', 'b', 'c'])
    const bad = stub(fail(400))
    await expect(generateJson(options(['a', 'b']))).rejects.toMatchObject({ kind: 'bad_request' })
    expect(bad).toHaveBeenCalledTimes(1)
  })

  it('시간이 지나면 timeout, 화면을 떠나면 aborted로 끝난다', async () => {
    vi.useFakeTimers()
    const hang = vi.fn((_: string, init: RequestInit) => new Promise<Response>((_, reject) => init.signal!.addEventListener('abort', () => reject(new Error('x')))))
    vi.stubGlobal('fetch', hang)
    const late = expect(generateJson(options(['a']))).rejects.toMatchObject({ kind: 'timeout' })
    await vi.advanceTimersByTimeAsync(1_000)
    await late
    const controller = new AbortController()
    const left = expect(generateJson(options(['a', 'b'], controller.signal))).rejects.toMatchObject({ kind: 'aborted' })
    controller.abort()
    await left
    expect(hang).toHaveBeenCalledTimes(2)
  })

  it('키 확인: 없는 키, 틀린 키, 보낼 수 없는 글자를 가려낸다', async () => {
    await expect(verifyKeys([], signal())).rejects.toMatchObject({ kind: 'no_key' })
    stub(fail(400, { details: [{ reason: 'API_KEY_INVALID' }] }))
    await expect(verifyKeys(['bad'], signal())).rejects.toMatchObject({ kind: 'auth' })
    const none = stub()
    await expect(verifyKeys(['한글키'], signal())).rejects.toMatchObject({ kind: 'auth' })
    expect(none).not.toHaveBeenCalled()
    stub(new Error('offline'))
    await expect(verifyKeys(['k'], signal())).rejects.toBeInstanceOf(GeminiError)
  })

  it('키 여러 개를 나누고 오류를 분류한다', () => {
    expect(parseKeys(' a, b\n"c";a ')).toEqual(['a', 'b', 'c'])
    expect(classifyHttpError(429, { error: { details: [{ retryDelay: '7s' }] } })).toMatchObject({ kind: 'rate_limit', retryAfterMs: 7_000 })
    expect(classifyHttpError(503, {}).kind).toBe('server')
  })
})
