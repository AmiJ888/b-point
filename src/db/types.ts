/* ==========================================================
   Типы всех данных приложения.
   Даты храним строкой 'yyyy-MM-dd' (локальная дата телефона),
   время — 'HH:mm', моменты времени — ISO-строкой.
   Вес всегда в кг, длины в см (пересчёт в фунты/дюймы — только при показе).
   ========================================================== */

export type Lang = 'ru' | 'en'
export type ISODate = string // 'yyyy-MM-dd'

/** Общие настройки (одна запись с id = 'main'). */
export interface Settings {
  id: 'main'
  lang: Lang
  onboarded: boolean
  challengeStart: ISODate
  challengeEnd: ISODate
  weightUnit: 'kg' | 'lb'
  lengthUnit: 'cm' | 'in'
  pomodoroWork: number // минуты
  pomodoroBreak: number
  measurementFields: string[] // названия замеров (талия, бёдра…)
  currency?: string // символ валюты для финансов
  monthlyBudget?: number // лимит расходов в месяц
  lastBackup?: string // ISO
}

/** Сфера жизни. */
export interface Sphere {
  id: string
  name: string
  emoji: string
  color: string
  order: number
  goal?: string // цель на 3 месяца
  why?: string // зачем мне это
  vision?: string // «какая я 28 февраля» в этой сфере (Точка Б)
}

export interface Habit {
  id: string
  name: string
  emoji: string
  sphereId?: string
  days: number[] // дни недели 0=вс…6=сб; пусто = каждый день
  order: number
  archived?: boolean
  createdAt: ISODate
}

/** Отметка привычки за день. id = `${habitId}|${date}` */
export interface HabitLog {
  id: string
  habitId: string
  date: ISODate
}

export interface Exercise {
  name: string
  sets?: number
  reps?: number
  weight?: number
}

export interface Workout {
  id: string
  date: ISODate
  type: string
  duration: number // минуты
  intensity: number // 1–5
  exercises: Exercise[]
  note?: string
}

export interface WorkoutType {
  id: string
  name: string
}

export interface Steps {
  date: ISODate
  count: number
}

export interface Weight {
  date: ISODate
  value: number // кг
}

export interface Measurement {
  id: string
  date: ISODate
  values: Record<string, number> // см
}

/** Фото хранится как dataURL (уже сжатое). */
export interface Photo {
  id: string
  date: ISODate
  kind: 'progress'
  data: string
}

export type ExamId = 'sat' | 'ielts'

export interface Exam {
  id: ExamId
  name: string
  date: ISODate
  target: number
  current?: number
  weeklyHoursGoal: number
}

/** 0 не начато → 1 изучаю → 2 повторено → 3 уверенно */
export type TopicStatus = 0 | 1 | 2 | 3

export interface Topic {
  id: string
  examId: ExamId
  section: string
  name: string
  status: TopicStatus
  order: number
}

export interface FocusSession {
  id: string
  date: ISODate
  start: string // ISO
  end: string // ISO
  minutes: number
  examId?: ExamId
  topicId?: string
  planBlockId?: string
}

export interface MockTest {
  id: string
  date: ISODate
  examId: ExamId
  sections: Record<string, number>
  total: number
}

export type ProjectStatus = 'idea' | 'active' | 'paused' | 'done'
export type ProjectType = 'project' | 'work' | 'program'

export interface Project {
  id: string
  name: string
  type: ProjectType
  description?: string
  status: ProjectStatus
  color: string
  deadline?: ISODate
  startDate?: ISODate
  notes?: string
  links: string[]
  archived?: boolean
  order: number
  createdAt: ISODate
}

export interface Task {
  id: string
  title: string
  date?: ISODate // на какой день запланирована
  deadline?: ISODate
  time?: string
  done: boolean
  doneAt?: string
  projectId?: string
  sphereId?: string
  order: number
}

export type EventKind = 'event' | 'deadline' | 'goal' | 'milestone' | 'note'
export type RepeatType = 'none' | 'daily' | 'weekdays' | 'days' | 'weekly'

export interface CalendarEvent {
  id: string
  title: string
  kind: EventKind
  date: ISODate
  endDate?: ISODate // для полос на диапазон дат
  time?: string
  sphereId?: string
  repeat: RepeatType
  repeatDays?: number[]
  note?: string
}

export type BlockKind = 'study' | 'workout' | 'project' | 'rest' | 'other'

/** Блок плана дня. start/end — минуты от полуночи. */
export interface PlanBlock {
  id: string
  date: ISODate
  start: number
  end: number
  title: string
  kind: BlockKind
  sphereId?: string
  taskId?: string
  examId?: ExamId
}

export interface DayTemplate {
  id: string
  name: string
  blocks: Omit<PlanBlock, 'id' | 'date'>[]
}

export interface VisionCard {
  id: string
  data: string // dataURL
  caption?: string
  sphereId?: string
  order: number
}

export interface Milestone {
  id: string
  sphereId: string
  title: string
  date?: ISODate
  done: boolean
}

/** Оценка колеса баланса (1–10 по каждой сфере). */
export interface WheelRating {
  id: string
  date: ISODate
  ratings: Record<string, number>
}

export interface Checkin {
  date: ISODate
  mood: number // 1–5
  energy: number // 1–5
  sleep?: number // часы
  win?: string
  thought?: string
}

export interface WeeklyReview {
  weekStart: ISODate // понедельник недели, которую подводим
  went?: string
  didnt?: string
  lesson?: string
  focus?: string
  top3: string[]
  plan: { sat?: number; ielts?: number; workouts?: number }
  doneAt?: string
}

export interface Quote {
  id: string
  text: string
}

export interface Achievement {
  id: string
  unlockedAt: string
}

/** Прочие значения «ключ-значение» (письмо себе, отложенные напоминания…). */
export interface KV {
  key: string
  value: unknown
}

/* ---------- Дневник (в стиле Apple Notes) ---------- */
export interface Note {
  id: string
  date: ISODate // к какому дню относится запись
  createdAt: string // ISO
  updatedAt: string // ISO
  text: string // первая строка — заголовок
  mood?: number // 1–5
  pinned?: boolean
  photos?: string[] // dataURL, сжатые
}

/* ---------- Финансы ---------- */
export type TxType = 'expense' | 'income'

export interface FinCategory {
  id: string
  name: string
  emoji: string
  type: TxType
  order: number
}

export interface Transaction {
  id: string
  date: ISODate
  type: TxType
  amount: number
  categoryId: string
  note?: string
}

/** Финансовая цель (накопление). */
export interface FinGoal {
  id: string
  name: string
  emoji: string
  target: number
  saved: number
  deadline?: ISODate
  order: number
  doneAt?: string
}

/** Хотелка (wishlist). */
export interface Wish {
  id: string
  name: string
  price?: number
  link?: string
  photo?: string
  priority: 1 | 2 | 3 // 3 — очень хочу
  bought?: boolean
  createdAt: ISODate
}
