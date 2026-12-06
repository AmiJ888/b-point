/* Автоматическая сводка за неделю (пн–вс): тренировки, учёба, % привычек, задачи. */
import { db } from '../db/db'
import type { ISODate } from '../db/types'
import { addDaysISO } from './dates'
import { dayRatio, logSet } from './habits'

export async function weekSummary(monday: ISODate) {
  const end = addDaysISO(monday, 6)
  const inWeek = (d?: string) => !!d && d >= monday && d <= end
  const [workouts, sessions, habits, logs, tasks] = await Promise.all([
    db.workouts.where('date').between(monday, end, true, true).count(),
    db.focusSessions.where('date').between(monday, end, true, true).toArray(),
    db.habits.filter((h) => !h.archived).toArray(),
    db.habitLogs.where('date').between(monday, end, true, true).toArray(),
    db.tasks.toArray(),
  ])
  const done = logSet(logs)
  const ratios = Array.from({ length: 7 }, (_, i) => dayRatio(habits, done, addDaysISO(monday, i))).filter((r): r is number => r !== null)
  const weekTasks = tasks.filter((t) => inWeek(t.date) || inWeek(t.deadline))
  return {
    workouts,
    studyMin: sessions.reduce((a, s) => a + s.minutes, 0),
    habitsPct: ratios.length ? Math.round((ratios.reduce((a, b) => a + b, 0) / ratios.length) * 100) : null,
    tasksDone: weekTasks.filter((t) => t.done).length,
    tasksTotal: weekTasks.length,
  }
}
