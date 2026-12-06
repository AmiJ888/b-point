/* Хук: все активные привычки + множество отметок + переключатель. */
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import type { ISODate } from '../../db/types'
import { logId, logSet } from '../../lib/habits'

export function useHabits() {
  const habits = useLiveQuery(() => db.habits.orderBy('order').filter((h) => !h.archived).toArray(), []) ?? []
  const logs = useLiveQuery(() => db.habitLogs.toArray(), []) ?? []
  return { habits, done: logSet(logs) }
}

/** Отметить / снять отметку привычки за день. */
export async function toggleHabit(habitId: string, date: ISODate) {
  const id = logId(habitId, date)
  if (await db.habitLogs.get(id)) await db.habitLogs.delete(id)
  else {
    await db.habitLogs.put({ id, habitId, date })
    navigator.vibrate?.(10) // лёгкий отклик (где поддерживается)
  }
}
