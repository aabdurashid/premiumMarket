import type { Dict } from '../i18n'

/** Rasm bo'lmagan mahsulotlar uchun kategoriya bo'yicha rang va belgi */
export interface CategoryVisual {
  emoji: string
  gradient: string
  /** Yumshoq fon (ikonka uchun) */
  soft: string
  /** Qisqa shior — t.categories[tagline] */
  tagline: keyof Dict['categories']
}

const visuals: Record<string, CategoryVisual> = {
  'telegram-premium': {
    emoji: '⭐',
    gradient: 'from-violet-500 via-fuchsia-500 to-pink-500',
    soft: 'bg-violet-50 text-violet-600',
    tagline: 'premium',
  },
  'telegram-stars': {
    emoji: '🌟',
    gradient: 'from-amber-300 via-orange-400 to-rose-500',
    soft: 'bg-amber-50 text-amber-600',
    tagline: 'stars',
  },
  'telegram-boost': {
    emoji: '🚀',
    gradient: 'from-sky-400 via-blue-500 to-indigo-600',
    soft: 'bg-sky-50 text-sky-600',
    tagline: 'boost',
  },
  'telegram-nft': {
    emoji: '🎁',
    gradient: 'from-emerald-300 via-teal-500 to-cyan-600',
    soft: 'bg-emerald-50 text-emerald-600',
    tagline: 'nft',
  },
  'telegram-gif': {
    emoji: '🎞️',
    gradient: 'from-pink-400 via-rose-500 to-red-500',
    soft: 'bg-rose-50 text-rose-600',
    tagline: 'gif',
  },
}

export function categoryVisual(slug: string): CategoryVisual {
  return (
    visuals[slug] ?? {
      emoji: '🛍️',
      gradient: 'from-slate-400 to-slate-600',
      soft: 'bg-slate-100 text-slate-600',
      tagline: 'other',
    }
  )
}
