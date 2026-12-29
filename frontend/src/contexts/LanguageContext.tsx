import { Fragment, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { DICTS, LOCALES, STORAGE_KEY, readStoredLang, setCurrentLang, type Lang } from '../i18n'
import { LanguageContext } from './language-context'
import { updateProfile, type Profile } from '../services/user.service'
import type { User } from '../types/user'

/** Til bilan bog'liq ma'lumotlar (katalog nomlari server tomonidan tarjima qilinadi) */
const LOCALIZED_QUERIES = ['categories', 'products', 'product']

export function LanguageProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [lang, setLangState] = useState<Lang>(readStoredLang)

  useEffect(() => {
    document.documentElement.lang = LOCALES[lang].split('-')[0]
  }, [lang])

  // Boshqa tabda o'zgarsa sinxronlash
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        const next = readStoredLang()
        setCurrentLang(next)
        qc.removeQueries({ predicate: (q) => LOCALIZED_QUERIES.includes(String(q.queryKey[0])) })
        setLangState(next)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [qc])

  const setLang = useCallback(
    (next: Lang) => {
      if (next === lang) return
      try {
        localStorage.setItem(STORAGE_KEY, next)
      } catch {
        /* localStorage yopiq bo'lsa ham ishlayveradi */
      }
      setCurrentLang(next)
      // Eski tildagi katalog ma'lumotlari ko'rinib qolmasligi uchun
      qc.removeQueries({ predicate: (q) => LOCALIZED_QUERIES.includes(String(q.queryKey[0])) })
      setLangState(next)

      // Kirgan foydalanuvchi uchun serverga ham yozamiz (bot xabarlari shu tilda bo'ladi)
      if (qc.getQueryData<User | null>(['auth', 'me'])) {
        updateProfile({ languageCode: next })
          .then((p) => qc.setQueryData<Profile>(['profile'], p))
          .catch(() => {
            /* sayt tili baribir o'zgaradi */
          })
      }
    },
    [lang, qc],
  )

  const value = useMemo(() => ({ lang, t: DICTS[lang], setLang }), [lang, setLang])

  // key: til almashganda butun daraxt yangi til bilan qayta chiziladi (sana/pul formatlari ham)
  return (
    <LanguageContext.Provider value={value}>
      <Fragment key={lang}>{children}</Fragment>
    </LanguageContext.Provider>
  )
}
