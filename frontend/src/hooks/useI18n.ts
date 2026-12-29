import { useContext } from 'react'
import { LanguageContext } from '../contexts/language-context'

export function useI18n() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useI18n LanguageProvider ichida ishlatilishi kerak')
  return ctx
}
