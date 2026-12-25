/** 대화 카드의 형식과 검증. 브라우저와 프록시가 같은 파일을 쓴다(TRD §2). */

export type Lang = 'ko' | 'en'
export type Text = Record<Lang, string>
export type Pace = 'short' | 'standard' | 'deep'

export interface Option {
  label: Text
  act: 'next' | 'hint'
  reply: Text
}

export interface Step {
  q: Text
  options: Option[]
  hint: Text
  bridge: Text
}

export interface Card {
  id: string
  title: Text
  ask: Text
  steps: Step[]
  close: Text
  check: Text
}

export const PACES: readonly Pace[] = ['short', 'standard', 'deep']
export const STEP_COUNT: Record<Pace, number> = { short: 2, standard: 3, deep: 4 }

const MAX = { title: 60, ask: 120, q: 140, label: 48, line: 180, close: 420, check: 220 } as const
const FORBIDDEN = /https?:|www\.|<\/?[a-z]|\]\(/i

export class CardError extends Error {}

/** 두 언어 문구 하나를 검사한다. 빈 값, 링크, 태그, 뒤바뀐 언어를 거절한다. */
export function parseText(value: unknown, path: string, max: number): Text {
  const out = {} as Text
  for (const lang of ['ko', 'en'] as const) {
    const raw = (value as Partial<Text> | null | undefined)?.[lang]
    if (typeof raw !== 'string' || !raw.trim()) throw new CardError(`${path}.${lang}: missing`)
    const s = raw.trim()
    if (s.length > max) throw new CardError(`${path}.${lang}: longer than ${max}`)
    if (FORBIDDEN.test(s)) throw new CardError(`${path}.${lang}: link or markup`)
    out[lang] = s
  }
  if (!/[가-힣]/.test(out.ko)) throw new CardError(`${path}.ko: not Korean`)
  if (/[가-힣]/.test(out.en)) throw new CardError(`${path}.en: contains Korean`)
  return out
}

/** 알 수 없는 값을 검사해 허용된 필드만 담은 새 카드를 돌려준다. 어긋나면 CardError. */
export function validateCard(
  value: unknown,
  expect: { id: string; min: number; max: number; options?: 0 | 2 },
): Card {
  const v = value as Partial<Record<keyof Card, unknown>> | null
  if (!v || typeof v !== 'object') throw new CardError('card: not an object')
  if (!Array.isArray(v.steps) || v.steps.length < expect.min) {
    throw new CardError(`steps: expected at least ${expect.min}`)
  }
  const optionCount = expect.options ?? 2
  return {
    id: expect.id,
    title: parseText(v.title, 'title', MAX.title),
    ask: parseText(v.ask, 'ask', MAX.ask),
    steps: v.steps.slice(0, expect.max).map((raw: Partial<Step> | null, i): Step => {
      const at = `steps[${i}]`
      const options = Array.isArray(raw?.options) ? raw.options : []
      if (options.length !== optionCount) throw new CardError(`${at}.options: expected ${optionCount}`)
      const parsed = options.map((o: Partial<Option> | null, j): Option => {
        if (o?.act !== 'next' && o?.act !== 'hint') throw new CardError(`${at}.options[${j}].act`)
        return {
          label: parseText(o.label, `${at}.options[${j}].label`, MAX.label),
          act: o.act,
          reply: parseText(o.reply, `${at}.options[${j}].reply`, MAX.line),
        }
      })
      if (optionCount > 0 && !parsed.some((o) => o.act === 'next')) {
        throw new CardError(`${at}.options: no way forward`)
      }
      return {
        q: parseText(raw?.q, `${at}.q`, MAX.q),
        options: parsed,
        hint: parseText(raw?.hint, `${at}.hint`, MAX.line),
        bridge: parseText(raw?.bridge, `${at}.bridge`, MAX.line),
      }
    }),
    close: parseText(v.close, 'close', MAX.close),
    check: parseText(v.check, 'check', MAX.check),
  }
}

/** 주제 카드를 대화 길이에 맞게 앞에서부터 자른다. */
export function trimCard(card: Card, pace: Pace): Card {
  return { ...card, steps: card.steps.slice(0, STEP_COUNT[pace]) }
}
