/* ==========================================================
   Сбор всего, что относится к дням календаря:
   события (с повторами и периодами), задачи и дедлайны, проекты-программы,
   тренировки, фокус-сессии (учёба), вес, экзамены, фиксация версии.
   Всё грузится одним запросом и раскладывается по дням в памяти.
   ========================================================== */
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import type {
  CalendarEvent, Exam, FocusSession, ISODate, Milestone, Project, Sphere, Task, Weight, Workout,
} from '../../db/types'
import { fromISO } from '../../lib/dates'

export interface CalData {
  events: CalendarEvent[]
  tasks: Task[]
  projects: Project[]
  workouts: Workout[]
  sessions: FocusSession[]
  weights: Weight[]
  exams: Exam[]
  spheres: Sphere[]
  milestones: Milestone[]
}

export function useCalendarData(): CalData | undefined {
  return useLiveQuery(async () => {
    const [events, tasks, projects, workouts, sessions, weights, exams, spheres, milestones] = await Promise.all([
      db.events.toArray(), db.tasks.toArray(), db.projects.toArray(), db.workouts.toArray(),
      db.focusSessions.toArray(), db.weights.toArray(), db.exams.toArray(), db.spheres.toArray(), db.milestones.toArray(),
    ])
    return { events, tasks, projects, workouts, sessions, weights, exams, spheres, milestones }
  }, [])
}

/** Происходит ли событие в эту дату (с учётом повторов). */
export function occursOn(e: CalendarEvent, d: ISODate): boolean {
  if (d < e.date) return false
  if (e.repeat === 'none') return e.endDate ? d <= e.endDate : d === e.date
  if (e.endDate && d > e.endDate) return false // для повторов endDate = «повторять до»
  const dow = fromISO(d).getDay()
  switch (e.repeat) {
    case 'daily': return true
    case 'weekdays': return dow >= 1 && dow <= 5
    case 'days': return (e.repeatDays ?? []).includes(dow)
    case 'weekly': return dow === fromISO(e.date).getDay()
  }
  return false
}

/** Период (полоса на несколько дней) — не повторяющееся событие с датой окончания. */
export const isRange = (e: CalendarEvent) => e.repeat === 'none' && !!e.endDate && e.endDate > e.date

export interface DayInfo {
  events: CalendarEvent[] // одиночные и повторяющиеся
  ranges: { id: string; title: string; color: string; start: ISODate; end: ISODate }[]
  deadlines: { id: string; title: string; color: string }[]
  tasks: Task[]
  workouts: Workout[]
  sessions: FocusSession[]
  studyMin: number
  weight?: Weight
  exams: Exam[]
  milestones: (Milestone & { color: string })[] // шаги целей сфер
  dots: string[] // цвета точек в ячейке месяца
}

export function dayInfo(data: CalData, d: ISODate): DayInfo {
  const sphereColor = (id?: string) => data.spheres.find((s) => s.id === id)?.color ?? '#9A9AA5'
  const projColor = (id?: string) => data.projects.find((p) => p.id === id)?.color ?? '#FF2D78'

  const all = data.events.filter((e) => occursOn(e, d))
  const events = all.filter((e) => !isRange(e) && e.kind !== 'deadline')
  const ranges = [
    ...all.filter(isRange).map((e) => ({ id: e.id, title: e.title, color: sphereColor(e.sphereId), start: e.date, end: e.endDate! })),
    // программы/проекты с началом и дедлайном — тоже полоса
    ...data.projects.filter((p) => !p.archived && p.startDate && p.deadline && p.startDate <= d && d <= p.deadline)
      .map((p) => ({ id: p.id, title: p.name, color: p.color, start: p.startDate!, end: p.deadline! })),
  ]
  const deadlines = [
    ...all.filter((e) => e.kind === 'deadline').map((e) => ({ id: e.id, title: e.title, color: '#FF2D78' })),
    ...data.tasks.filter((x) => x.deadline === d && !x.done).map((x) => ({ id: x.id, title: x.title, color: projColor(x.projectId) })),
    ...data.projects.filter((p) => p.deadline === d && !p.archived).map((p) => ({ id: p.id, title: p.name, color: p.color })),
  ]
  const tasks = data.tasks.filter((x) => x.date === d)
  const workouts = data.workouts.filter((w) => w.date === d)
  const sessions = data.sessions.filter((s) => s.date === d).sort((a, b) => a.start.localeCompare(b.start))
  const studyMin = sessions.reduce((a, s) => a + s.minutes, 0)
  const exams = data.exams.filter((e) => e.date === d)
  const milestones = data.milestones.filter((m) => m.date === d).map((m) => ({ ...m, color: sphereColor(m.sphereId) }))

  const dots = [
    ...events.map((e) => sphereColor(e.sphereId)),
    ...deadlines.map((x) => x.color),
    ...tasks.filter((x) => !x.done).map((x) => projColor(x.projectId)),
    ...milestones.filter((m) => !m.done).map((m) => m.color),
    ...(workouts.length ? ['#3DDC97'] : []),
  ].slice(0, 4)

  return { events, ranges, deadlines, tasks, workouts, sessions, studyMin, weight: data.weights.find((w) => w.date === d), exams, milestones, dots }
}
