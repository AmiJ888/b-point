/* Логика привычек: расписание, стрики, процент выполнения за день. */
import type { Habit, HabitLog, ISODate } from '../db/types'
import { addDaysISO, fromISO } from './dates'

/** Запланирована ли привычка на этот день (пустой список дней = каждый день). */
export function isScheduled(h: Habit, date: ISODate) {
  return h.days.length === 0 || h.days.includes(fromISO(date).getDay())
}

export const logId = (habitId: string, date: ISODate) => `${habitId}|${date}`

/** Множество «привычка|дата» для быстрых проверок. */
export const logSet = (logs: HabitLog[]) => new Set(logs.map((l) => l.id))

/**
 * Текущий стрик: сколько запланированных дней подряд выполнено.
 * Если сегодня ещё не отмечено — стрик не сгорает, считаем со вчера.
 */
export function currentStreak(h: Habit, done: Set<string>, today: ISODate) {
  let d = today
  if (isScheduled(h, d) && !done.has(logId(h.id, d))) d = addDaysISO(d, -1)
  let n = 0
  for (let i = 0; i < 400 && d >= h.createdAt; i++, d = addDaysISO(d, -1)) {
    if (!isScheduled(h, d)) continue
    if (done.has(logId(h.id, d))) n++
    else break
  }
  return n
}

/** Рекорд: самая длинная серия за всё время. */
export function bestStreak(h: Habit, done: Set<string>, today: ISODate) {
  let best = 0
  let cur = 0
  for (let d = h.createdAt; d <= today; d = addDaysISO(d, 1)) {
    if (!isScheduled(h, d)) continue
    if (done.has(logId(h.id, d))) best = Math.max(best, ++cur)
    else if (d !== today) cur = 0
  }
  return best
}

/** Доля выполненных привычек за день (null — ничего не было запланировано). */
export function dayRatio(habits: Habit[], done: Set<string>, date: ISODate): number | null {
  const planned = habits.filter((h) => h.createdAt <= date && isScheduled(h, date))
  if (!planned.length) return null
  return planned.filter((h) => done.has(logId(h.id, date))).length / planned.length
}
