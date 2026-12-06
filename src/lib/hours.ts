/* Подсчёт часов подготовки из фокус-сессий. */
import type { FocusSession, ISODate } from '../db/types'
import { weekStartISO } from './dates'

export const sumMin = (list: FocusSession[]) => list.reduce((a, s) => a + s.minutes, 0)

export function hoursStats(sessions: FocusSession[], today: ISODate) {
  const week = weekStartISO(today)
  return {
    today: sumMin(sessions.filter((s) => s.date === today)),
    week: sumMin(sessions.filter((s) => s.date >= week)),
    total: sumMin(sessions),
  }
}

/** «1 ч 25 мин» / «40 мин» / «3 ч» */
export function fmtMinutes(min: number, t: (k: 'exams.hm' | 'exams.m' | 'exams.hours', o: object) => string) {
  const h = Math.floor(min / 60)
  const m = Math.round(min % 60)
  if (!h) return t('exams.m', { m })
  if (!m) return t('exams.hours', { h })
  return t('exams.hm', { h, m })
}
