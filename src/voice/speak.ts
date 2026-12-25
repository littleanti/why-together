import type { Lang } from '../domain/card'

export const LOCALE: Record<Lang, string> = { ko: 'ko-KR', en: 'en-US' }

/** 이 기기에 그 언어의 목소리가 없다고 확실히 말할 수 있을 때만 false. 목록은 늦게 채워질 수 있다. */
export function canSpeak(lang: Lang): boolean {
  if (typeof speechSynthesis === 'undefined') return false
  const voices = speechSynthesis.getVoices()
  return voices.length === 0 || voices.some((v) => v.lang.toLowerCase().startsWith(lang))
}

/** iOS는 누른 순간에 소리를 한 번 내야 나중에 저절로 읽을 수 있다. 누름을 처리하는 함수에서 부른다. */
export function unlockSpeech(): void {
  if (typeof speechSynthesis === 'undefined' || speechSynthesis.speaking) return
  const silent = new SpeechSynthesisUtterance(' ')
  silent.volume = 0
  speechSynthesis.speak(silent)
}

/** 소리로 읽고, 끝나거나 읽지 못하면 done을 한 번 부른다. 돌려준 함수를 부르면 멈추고 done은 부르지 않는다. */
export function speak(text: string, lang: Lang, done: () => void): () => void {
  if (!canSpeak(lang)) {
    const skip = setTimeout(done, 0)
    return () => clearTimeout(skip)
  }
  let settled = false
  const finish = () => {
    if (settled) return
    settled = true
    clearTimeout(limit)
    done()
  }
  // 일부 브라우저는 끝났다는 이벤트를 보내지 않는다. 글자 수로 넉넉히 잡은 시간이 지나면 끝난 것으로 본다.
  const limit = setTimeout(finish, 5_000 + text.length * 260)
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = LOCALE[lang]
  utterance.rate = 0.92
  utterance.pitch = 1.1
  const voice = speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-') === LOCALE[lang])
  if (voice) utterance.voice = voice
  utterance.onend = finish
  utterance.onerror = finish
  speechSynthesis.cancel()
  speechSynthesis.speak(utterance)
  return () => {
    settled = true
    clearTimeout(limit)
    speechSynthesis.cancel()
  }
}
