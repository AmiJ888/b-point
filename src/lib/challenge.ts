/* Расчёты по челленджу: какой сегодня день, сколько осталось до фиксации. */
import type { Settings } from '../db/types'
import { daysBetween, todayISO } from './dates'

export interface ChallengeState {
  total: number // всего дней (90)
  day: number // текущий день 1..total (0 — ещё не начался)
  left: number // дней до фиксации версии
  progress: number // 0..1
  phase: 'before' | 'active' | 'finished'
  startsIn: number // через сколько дней начнётся (если before)
}

export function getChallenge(s: Pick<Settings, 'challengeStart' | 'challengeEnd'>, today = todayISO()): ChallengeState {
  const total = daysBetween(s.challengeStart, s.challengeEnd) + 1
  const sinceStart = daysBetween(s.challengeStart, today)
  const left = Math.max(0, daysBetween(today, s.challengeEnd))
  if (sinceStart < 0) return { total, day: 0, left, progress: 0, phase: 'before', startsIn: -sinceStart }
  if (today > s.challengeEnd) return { total, day: total, left: 0, progress: 1, phase: 'finished', startsIn: 0 }
  const day = sinceStart + 1
  return { total, day, left, progress: day / total, phase: 'active', startsIn: 0 }
}

/** Наступил ли день фиксации версии (или позже). */
export const isFinaleOpen = (s: Settings, today = todayISO()) => today >= s.challengeEnd

/** Фраза дня: стабильно одна и та же в течение дня. */
export function quoteOfDay(quotes: string[], today = todayISO()) {
  if (!quotes.length) return ''
  let h = 0
  for (const c of today) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return quotes[h % quotes.length]
}
