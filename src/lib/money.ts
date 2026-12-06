/* Форматирование денег: 12 500 ₸ */
import type { Lang } from '../db/types'

export function money(n: number, currency = '', lang: Lang = 'ru') {
  const s = new Intl.NumberFormat(lang === 'ru' ? 'ru-RU' : 'en-US', { maximumFractionDigits: n % 1 ? 2 : 0 }).format(n)
  if (!currency) return s
  return ['$', '€', '£'].includes(currency) ? `${currency}${s}` : `${s} ${currency}`
}
