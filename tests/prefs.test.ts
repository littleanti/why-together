import { expect, it } from 'vitest'
import { PREFS_KEY, clearPrefs, defaults, loadPrefs, parsePrefs, savePrefs } from '../src/domain/prefs'

function memory(initial?: string) {
  const map = new Map<string, string>(initial === undefined ? [] : [[PREFS_KEY, initial]])
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  }
}
const prefs = { pace: 'deep', motion: 'reduce', lang: 'en', voice: 'male' } as const

it('첫 언어는 브라우저 언어를 따른다', () => {
  expect(defaults('ko-KR').lang).toBe('ko')
  expect(defaults('fr').lang).toBe('en')
  expect(defaults(undefined).lang).toBe('ko')
})

it('허용한 필드만 저장하고 그대로 읽는다', () => {
  const s = memory()
  expect(savePrefs({ ...prefs, name: '비밀' } as never, s)).toBe(true)
  expect(s.map.get(PREFS_KEY)).toBe('{"v":1,"pace":"deep","motion":"reduce","lang":"en","voice":"male"}')
  expect(loadPrefs('ko', s)).toEqual({ prefs, remembered: true })
})

it.each(['{', 'null', '[]', '{"v":2,"pace":"short","motion":"system","lang":"ko"}', '{"v":1,"pace":"fast","motion":"system","lang":"ko"}', '{"v":1,"pace":"short","motion":"system","lang":"ko","voice":"robot"}'])(
  '손상되거나 모르는 값 %s은 무시한다',
  (raw) => {
    expect(parsePrefs(raw)).toBeNull()
    expect(loadPrefs('ko', memory(raw))).toEqual({ prefs: defaults('ko'), remembered: false })
  },
)

it('목소리를 고르기 전에 저장한 설정도 그대로 읽는다', () => {
  expect(parsePrefs('{"v":1,"pace":"deep","motion":"reduce","lang":"en"}')).toEqual({ ...prefs, voice: 'female' })
})

it('더 새로운 버전의 값은 덮어쓰지 않는다', () => {
  const s = memory('{"v":2}')
  expect(savePrefs(prefs, s)).toBe(false)
  expect(s.map.get(PREFS_KEY)).toBe('{"v":2}')
})

it('저장소가 막히면 기본값으로 진행하고 실패를 알린다', () => {
  const deny = () => { throw new Error('denied') }
  const s = { getItem: deny, setItem: deny, removeItem: deny }
  expect(loadPrefs('ko', s)).toEqual({ prefs: defaults('ko'), remembered: false })
  expect(savePrefs(prefs, s)).toBe(false)
  expect(clearPrefs(s)).toBe(false)
  expect(savePrefs(prefs, null)).toBe(false)
})
