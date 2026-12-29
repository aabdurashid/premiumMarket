import { useId } from 'react'
import type { Lang } from '../../i18n/core'

/** Doira shaklidagi bayroq (SVG — Windows'da ham to'g'ri ko'rinadi) */
export default function Flag({ lang, className = 'h-6 w-6' }: { lang: Lang; className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <span className={`inline-flex shrink-0 overflow-hidden rounded-full shadow-sm ring-1 ring-black/10 ${className}`} aria-hidden>
      <svg viewBox="0 0 30 30" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
        {lang === 'uz' && (
          <>
            <rect width="30" height="10" fill="#0099B5" />
            <rect y="10" width="30" height="10" fill="#fff" />
            <rect y="20" width="30" height="10" fill="#1EB53A" />
            <rect y="9.6" width="30" height="0.8" fill="#CE1126" />
            <rect y="19.6" width="30" height="0.8" fill="#CE1126" />
            <circle cx="9.5" cy="5.2" r="3" fill="#fff" />
            <circle cx="10.6" cy="5.2" r="2.6" fill="#0099B5" />
            {[0, 1, 2].flatMap((row) =>
              [0, 1, 2].map((col) => (
                <circle key={`${row}${col}`} cx={14 + col * 2.1} cy={3 + row * 2.2} r="0.55" fill="#fff" />
              )),
            )}
          </>
        )}
        {lang === 'ru' && (
          <>
            <rect width="30" height="10" fill="#fff" />
            <rect y="10" width="30" height="10" fill="#0039A6" />
            <rect y="20" width="30" height="10" fill="#D52B1E" />
          </>
        )}
        {lang === 'en' && (
          <svg viewBox="15 0 30 30" width="30" height="30">
            <defs>
              <clipPath id={`t${id}`}>
                <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
              </clipPath>
            </defs>
            <rect width="60" height="30" fill="#012169" />
            <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
            <path d="M0,0 L60,30 M60,0 L0,30" clipPath={`url(#t${id})`} stroke="#C8102E" strokeWidth="4" />
            <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
            <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
          </svg>
        )}
      </svg>
    </span>
  )
}
