import type { Line, TeacherVoice } from '../ai/tts'
import type { Lang } from '../domain/card'
import type { Teacher } from '../domain/prefs'
import { canPlay, openPlayer, unlockPlayer } from './player'

export const LOCALE: Record<Lang, string> = { ko: 'ko-KR', en: 'en-US' }

/** 이 기기에 그 언어의 목소리가 없다고 확실히 말할 수 있을 때만 false. 목록은 늦게 채워질 수 있다. */
function hasDeviceVoice(lang: Lang): boolean {
  if (typeof speechSynthesis === 'undefined') return false
  const voices = speechSynthesis.getVoices()
  return voices.length === 0 || voices.some((v) => v.lang.toLowerCase().startsWith(lang))
}

/** iOS는 누른 순간에 소리를 한 번 내야 나중에 저절로 읽을 수 있다. 누름을 처리하는 함수에서 부른다. */
export function unlockSpeech(): void {
  unlockPlayer()
  if (typeof speechSynthesis === 'undefined' || speechSynthesis.speaking) return
  const silent = new SpeechSynthesisUtterance(' ')
  silent.volume = 0
  speechSynthesis.speak(silent)
}

/** 브라우저는 목소리의 성별을 알려 주지 않는다. Windows, Edge, Chrome, Apple의 이름으로 짐작한다. */
const NAMES: Record<Teacher, RegExp> = {
  female: /sunhi|heami|yuna|sora|suri|jian|google 한국|google us english|aria|jenny|ava\b|emma|michelle|zira|samantha|allison/i,
  male: /injoon|hyunsu|minsu|guy\b|andrew|brian|christopher|eric\b|roger|steffan|david|mark\b|aaron|evan|nathan/i,
}
const NATURAL = /natural|premium|enhanced|siri/i

/** 그 언어의 목소리 가운데 고른 성별과 자연스러운 것을 앞세운다. */
export function pickDeviceVoice<V extends { name: string; lang: string }>(voices: V[], lang: Lang, teacher: Teacher): V | undefined {
  const score = (v: V) => (NAMES[teacher].test(v.name) ? 2 : 0) + (NATURAL.test(v.name) ? 1 : 0)
  return voices
    .filter((v) => v.lang.replace('_', '-') === LOCALE[lang])
    .reduce<V | undefined>((best, v) => (!best || score(v) > score(best) ? v : best), undefined)
}

function speakWithDevice({ text, lang, teacher }: Line, done: () => void): () => void {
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
  const voice = pickDeviceVoice(speechSynthesis.getVoices(), lang, teacher)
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

/** 이 시간 안에 첫 소리가 오지 않으면 기기 목소리로 읽는다. */
const FIRST_SOUND_MS = 5_000

/** 무엇으로 읽는가: 선생님 목소리, 기기 목소리, 읽을 방법이 없음 */
export type SpokenBy = 'teacher' | 'device' | 'none'

/**
 * 선생님 목소리로 읽고, 쓸 수 없으면 기기 목소리로 읽는다. 끝나거나 읽지 못하면 done을 한 번 부른다.
 * 돌려준 함수를 부르면 멈추고 done은 부르지 않는다.
 */
export function speak(line: Line, voice: TeacherVoice, onVoice: (by: SpokenBy) => void, done: () => void): () => void {
  const controller = new AbortController()
  const giveUpAt = Date.now() + FIRST_SOUND_MS
  let stop = () => {}

  const fallBack = () => {
    const able = hasDeviceVoice(line.lang)
    onVoice(able ? 'device' : 'none')
    if (able) stop = speakWithDevice(line, done)
    else done()
  }
  const run = async () => {
    const player = canPlay() ? await openPlayer().catch(() => null) : null
    if (controller.signal.aborted) return
    if (!player) return fallBack()
    stop = player.stop
    let started = false
    try {
      await voice.play(line, giveUpAt, controller.signal, (sound) => {
        player.add(sound)
        if (!started) onVoice('teacher')
        started = true
      })
    } catch {
      if (controller.signal.aborted) return
      if (!started) return fallBack()
      // 중간에 끊기면 받은 데까지만 읽는다. 글은 화면에 있다.
    }
    if (!controller.signal.aborted) player.finish(done)
  }
  void run()
  return () => {
    controller.abort()
    stop()
  }
}
