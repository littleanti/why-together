/** 이용자의 Gemini 키 보관 — SoCall `keyStore.ts`의 방식. 저장은 이용자가 고를 때만 한다(TRD §7). */

export const KEY_STORAGE = 'whyTogether:geminiKey'
export const KEY_HELP_URL = 'https://aistudio.google.com/app/apikey'

export function loadKey(): string {
  try {
    return localStorage.getItem(KEY_STORAGE) ?? ''
  } catch {
    return ''
  }
}

export function saveKey(key: string): boolean {
  try {
    localStorage.setItem(KEY_STORAGE, key)
    return localStorage.getItem(KEY_STORAGE) === key
  } catch {
    return false
  }
}

export function forgetKey(): boolean {
  try {
    localStorage.removeItem(KEY_STORAGE)
    return localStorage.getItem(KEY_STORAGE) === null
  } catch {
    return false
  }
}
