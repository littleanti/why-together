import { createContext, useContext } from 'react'
import type { Lang, Text } from '../domain/card'
import { UI, type Strings } from '../i18n/ui'

export const LangContext = createContext<Lang>('ko')

/** 화면 문구 s와, 두 언어 문구를 지금 언어로 고르는 t */
export function useLang(): { lang: Lang; s: Strings; t: (text: Text) => string } {
  const lang = useContext(LangContext)
  return { lang, s: UI[lang], t: (text) => text[lang] }
}
