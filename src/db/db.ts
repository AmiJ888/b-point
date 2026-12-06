/* ==========================================================
   База данных в IndexedDB (через Dexie).
   Всё хранится только на телефоне.

   ВАЖНО при доработках: если меняешь список индексов таблиц,
   добавь новую версию this.version(N+1).stores({...}), не меняй старую —
   иначе данные на телефоне не обновятся.
   ========================================================== */
import Dexie, { type Table } from 'dexie'
import type * as T from './types'

export class BPointDB extends Dexie {
  settings!: Table<T.Settings, string>
  spheres!: Table<T.Sphere, string>
  habits!: Table<T.Habit, string>
  habitLogs!: Table<T.HabitLog, string>
  workouts!: Table<T.Workout, string>
  workoutTypes!: Table<T.WorkoutType, string>
  steps!: Table<T.Steps, string>
  weights!: Table<T.Weight, string>
  measurements!: Table<T.Measurement, string>
  photos!: Table<T.Photo, string>
  exams!: Table<T.Exam, string>
  topics!: Table<T.Topic, string>
  focusSessions!: Table<T.FocusSession, string>
  mockTests!: Table<T.MockTest, string>
  projects!: Table<T.Project, string>
  tasks!: Table<T.Task, string>
  events!: Table<T.CalendarEvent, string>
  planBlocks!: Table<T.PlanBlock, string>
  dayTemplates!: Table<T.DayTemplate, string>
  visionCards!: Table<T.VisionCard, string>
  milestones!: Table<T.Milestone, string>
  wheelRatings!: Table<T.WheelRating, string>
  checkins!: Table<T.Checkin, string>
  weeklyReviews!: Table<T.WeeklyReview, string>
  quotes!: Table<T.Quote, string>
  achievements!: Table<T.Achievement, string>
  kv!: Table<T.KV, string>
  notes!: Table<T.Note, string>
  finCategories!: Table<T.FinCategory, string>
  transactions!: Table<T.Transaction, string>
  finGoals!: Table<T.FinGoal, string>
  wishes!: Table<T.Wish, string>

  constructor() {
    super('b-point')
    // Первое поле — первичный ключ, остальные — индексы для поиска.
    this.version(1).stores({
      settings: 'id',
      spheres: 'id, order',
      habits: 'id, order',
      habitLogs: 'id, habitId, date',
      workouts: 'id, date',
      workoutTypes: 'id',
      steps: 'date',
      weights: 'date',
      measurements: 'id, date',
      photos: 'id, date',
      exams: 'id',
      topics: 'id, examId, order',
      focusSessions: 'id, date, examId',
      mockTests: 'id, date, examId',
      projects: 'id, order',
      tasks: 'id, date, deadline, projectId',
      events: 'id, date',
      planBlocks: 'id, date',
      dayTemplates: 'id',
      visionCards: 'id, order',
      milestones: 'id, sphereId',
      wheelRatings: 'id, date',
      checkins: 'date',
      weeklyReviews: 'weekStart',
      quotes: 'id',
      achievements: 'id',
      kv: 'key',
    })
    // v2: дневник и финансы
    // (категории трат создаются в ensureSeed, если их ещё нет)
    this.version(2).stores({
      notes: 'id, date, updatedAt',
      finCategories: 'id, type, order',
      transactions: 'id, date, categoryId',
      finGoals: 'id, order',
      wishes: 'id, createdAt',
    })
  }
}

export const db = new BPointDB()

/** Все имена таблиц — для экспорта/импорта. */
export const TABLE_NAMES = db.tables.map((t) => t.name)

/** Уникальный id для новых записей. */
export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}

/** Просим браузер не удалять наши данные при нехватке места. */
export async function requestPersistence() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist()
    }
  } catch {
    /* не критично */
  }
}

/** Хелперы для таблицы ключ-значение. */
export async function kvGet<V>(key: string, fallback: V): Promise<V> {
  const row = await db.kv.get(key)
  return row ? (row.value as V) : fallback
}
export function kvSet(key: string, value: unknown) {
  return db.kv.put({ key, value })
}
