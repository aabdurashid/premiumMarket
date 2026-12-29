import en, { type Dict } from './en'
import uz from './uz'
import ru from './ru'
import { getLang, type Lang } from './core'

export const DICTS: Record<Lang, Dict> = { en, uz, ru }

/** React'dan tashqarida joriy til lug'ati */
export const tNow = (): Dict => DICTS[getLang()]

export type { Dict }
export * from './core'
