import { PACES, type Lang, type Pace } from './card'

export const PREFS_KEY = 'whyTogether:prefs:v1'

export const TEACHERS = ['female', 'male'] as const
/** 선생님 목소리 */
export type Teacher = (typeof TEACHERS)[number]

export interface Prefs {
  pace: Pace
  motion: 'system' | 'reduce'
  lang: Lang
  voice: Teacher
}

export interface Loaded {
  prefs: Prefs
  /** 저장된 유효한 설정이 있었는지 = ‘기억하기’가 켜져 있는지 */
  remembered: boolean
}

export function defaults(language: string | undefined): Prefs {
  return {
    pace: 'short',
    motion: 'system',
    lang: (language ?? 'ko').toLowerCase().startsWith('ko') ? 'ko' : 'en',
    voice: 'female',
  }
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function store(): Store | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/** 값이 하나라도 허용 범위를 벗어나면 통째로 무시한다. 원본은 건드리지 않는다. */
export function parsePrefs(raw: string | null): Prefs | null {
  if (!raw) return null
  try {
    const v = JSON.parse(raw) as Record<string, unknown> | null
    if (!v || v.v !== 1) return null
    // 목소리를 고르기 전에 저장한 값에는 voice가 없다.
    const { pace, motion, lang, voice = 'female' } = v
    if (!PACES.includes(pace as Pace)) return null
    if (motion !== 'system' && motion !== 'reduce') return null
    if (lang !== 'ko' && lang !== 'en') return null
    if (!TEACHERS.includes(voice as Teacher)) return null
    return { pace: pace as Pace, motion, lang, voice: voice as Teacher }
  } catch {
    return null
  }
}

export function loadPrefs(language: string | undefined, s: Store | null = store()): Loaded {
  let saved: Prefs | null = null
  try {
    saved = parsePrefs(s?.getItem(PREFS_KEY) ?? null)
  } catch {
    saved = null
  }
  return { prefs: saved ?? defaults(language), remembered: saved !== null }
}

/** 알 수 없는 버전의 값이 있으면 덮어쓰지 않는다. */
export function savePrefs(prefs: Prefs, s: Store | null = store()): boolean {
  try {
    if (!s) return false
    const existing = s.getItem(PREFS_KEY)
    if (existing) {
      let version: unknown = 1
      try {
        version = (JSON.parse(existing) as { v?: unknown } | null)?.v
      } catch {
        // 깨진 값은 새 값으로 바꾼다.
      }
      if (typeof version === 'number' && version > 1) return false
    }
    const value = JSON.stringify({ v: 1, pace: prefs.pace, motion: prefs.motion, lang: prefs.lang, voice: prefs.voice })
    s.setItem(PREFS_KEY, value)
    return s.getItem(PREFS_KEY) === value
  } catch {
    return false
  }
}

export function clearPrefs(s: Store | null = store()): boolean {
  try {
    if (!s) return false
    s.removeItem(PREFS_KEY)
    return s.getItem(PREFS_KEY) === null
  } catch {
    return false
  }
}
