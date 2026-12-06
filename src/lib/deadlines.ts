/* Сбор ближайших дедлайнов из задач, проектов и событий календаря. */
import { db } from '../db/db'
import type { ISODate } from '../db/types'

export interface Deadline {
  id: string
  title: string
  date: ISODate
  color?: string
  source: 'task' | 'project' | 'event'
}

export async function upcomingDeadlines(today: ISODate, limit = 3): Promise<Deadline[]> {
  const [tasks, projects, events] = await Promise.all([
    db.tasks.where('deadline').aboveOrEqual(today).filter((t) => !t.done).toArray(),
    db.projects.filter((p) => !!p.deadline && p.deadline >= today && p.status !== 'done' && !p.archived).toArray(),
    db.events.where('date').aboveOrEqual(today).filter((e) => e.kind === 'deadline').toArray(),
  ])
  const colorOf = (pid?: string) => projects.find((p) => p.id === pid)?.color
  const all: Deadline[] = [
    ...tasks.map((t) => ({ id: t.id, title: t.title, date: t.deadline!, color: colorOf(t.projectId), source: 'task' as const })),
    ...projects.map((p) => ({ id: p.id, title: p.name, date: p.deadline!, color: p.color, source: 'project' as const })),
    ...events.map((e) => ({ id: e.id, title: e.title, date: e.date, source: 'event' as const })),
  ]
  return all.sort((a, b) => a.date.localeCompare(b.date)).slice(0, limit)
}
