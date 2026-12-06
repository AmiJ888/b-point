/* Работа с датами. Везде используем ЛОКАЛЬНУЮ дату телефона, не UTC. */
import { format, parseISO, differenceInCalendarDays, addDays, startOfWeek } from 'date-fns'
import { ru, enUS } from 'date-fns/locale'
import type { ISODate, Lang } from '../db/types'

/** Дата → 'yyyy-MM-dd' */
export const toISO = (d: Date): ISODate => format(d, 'yyyy-MM-dd')
/** 'yyyy-MM-dd' → Date (локальная полночь) */
export const fromISO = (s: ISODate): Date => parseISO(s)
export const todayISO = (): ISODate => toISO(new Date())

export const daysBetween = (from: ISODate, to: ISODate) => differenceInCalendarDays(fromISO(to), fromISO(from))
export const addDaysISO = (d: ISODate, n: number) => toISO(addDays(fromISO(d), n))
/** Понедельник недели, в которую входит дата. */
export const weekStartISO = (d: ISODate) => toISO(startOfWeek(fromISO(d), { weekStartsOn: 1 }))

export const dfLocale = (lang: Lang) => (lang === 'ru' ? ru : enUS)

/** Красивый вывод даты, например «28 февраля» / «February 28». */
export function fmt(d: ISODate, lang: Lang, pattern = 'd MMMM') {
  return format(fromISO(d), pattern, { locale: dfLocale(lang) })
}
