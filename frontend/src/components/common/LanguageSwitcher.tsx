import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../hooks/useI18n'
import { LANGS } from '../../i18n'
import Flag from './Flag'

/** Header'dagi bayroqli til tanlash menyusi */
export default function LanguageSwitcher({ align = 'right' }: { align?: 'left' | 'right' }) {
  const { lang, setLang, t } = useI18n()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t.nav.language}: ${t.languages[lang].label}`}
        className={`flex h-10 items-center gap-1.5 rounded-xl px-2 text-xs font-extrabold text-slate-700 transition hover:bg-brand-50 hover:text-brand-700 ${
          open ? 'bg-brand-50 text-brand-700' : ''
        }`}
      >
        <Flag lang={lang} className="h-5 w-5" />
        <span className="uppercase">{lang}</span>
        <svg viewBox="0 0 24 24" className={`h-3.5 w-3.5 transition ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={t.nav.language}
          className={`card absolute top-12 z-50 w-52 animate-fade-up overflow-hidden p-1.5 shadow-2xl ${align === 'right' ? 'right-0' : 'left-0'}`}
        >
          {LANGS.map((l) => {
            const active = l === lang
            return (
              <li key={l}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    setOpen(false)
                    setLang(l)
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                    active ? 'bg-brand-50 text-brand-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <Flag lang={l} className="h-6 w-6" />
                  <span className="flex-1">
                    <span className="block font-bold">{t.languages[l].label}</span>
                    <span className="block text-xs text-slate-500">{t.languages[l].native}</span>
                  </span>
                  {active && (
                    <svg viewBox="0 0 24 24" className="h-4 w-4 text-brand-500" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="m5 12 5 5 9-10" />
                    </svg>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
