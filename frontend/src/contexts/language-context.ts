import { createContext } from 'react'
import type { Dict, Lang } from '../i18n'

export interface LanguageContextValue {
  lang: Lang
  t: Dict
  setLang: (l: Lang) => void
}

export const LanguageContext = createContext<LanguageContextValue | null>(null)
