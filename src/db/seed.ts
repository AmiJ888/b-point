/* ==========================================================
   Предзаполнение при первом запуске: настройки, сферы, экзамены
   с темами, проекты, типы тренировок.
   Названия берутся из файлов локализации (раздел seed).
   ========================================================== */
import i18n from '../i18n'
import { db } from './db'
import { todayISO } from '../lib/dates'
import type { Lang, Settings, Sphere, Topic, ExamId } from './types'

export const DEFAULT_SETTINGS: Settings = {
  id: 'main',
  lang: 'ru',
  onboarded: false,
  challengeStart: '2026-12-01',
  challengeEnd: '2027-02-28',
  weightUnit: 'kg',
  lengthUnit: 'cm',
  pomodoroWork: 25,
  pomodoroBreak: 5,
  measurementFields: [],
}

/** Сферы жизни: стабильные id, чтобы можно было перевести названия. */
const SPHERES: { key: keyof typeof import('../i18n/ru').default.seed.spheres; emoji: string; color: string }[] = [
  { key: 'health', emoji: '💪', color: '#FF2D78' },
  { key: 'study', emoji: '📚', color: '#3DA9FC' },
  { key: 'career', emoji: '🚀', color: '#B46CFF' },
  { key: 'friends', emoji: '🫶', color: '#FF9F43' },
  { key: 'finance', emoji: '💰', color: '#3DDC97' },
  { key: 'growth', emoji: '🌱', color: '#7CE38B' },
  { key: 'rest', emoji: '🌙', color: '#6C7BFF' },
  { key: 'selfcare', emoji: '🌸', color: '#FF7EB6' },
]

/** Структура SAT и IELTS (названия официальные, на английском). */
const SAT: [string, string[]][] = [
  ['Reading & Writing', ['Information and Ideas', 'Craft and Structure', 'Expression of Ideas', 'Standard English Conventions']],
  ['Math', ['Algebra', 'Advanced Math', 'Problem-Solving and Data Analysis', 'Geometry and Trigonometry']],
]
const IELTS: [string, string[]][] = [
  ['Listening', ['Listening']],
  ['Reading', ['Reading']],
  ['Writing', ['Task 1', 'Task 2']],
  ['Speaking', ['Part 1', 'Part 2', 'Part 3']],
  ['Vocabulary', ['Vocabulary']],
]

function topics(examId: ExamId, data: [string, string[]][]): Topic[] {
  let order = 0
  return data.flatMap(([section, names]) =>
    names.map((name) => ({ id: `${examId}-${order}`, examId, section, name, status: 0 as const, order: order++ })),
  )
}

const PROJECTS = [
  { key: 'internship', type: 'work', color: '#3DA9FC' },
  { key: 'myfuture', type: 'project', color: '#FF2D78' },
  { key: 'ignis', type: 'project', color: '#FF9F43' },
] as const

const WORKOUT_TYPES = ['run', 'gym', 'home', 'yoga', 'stretch', 'other'] as const

/** Создаёт стартовые данные, если база пустая. */
export async function ensureSeed(): Promise<Settings> {
  const existing = await db.settings.get('main')
  if (existing) {
    await seedFinCategories(existing.lang) // для тех, у кого приложение стояло до появления финансов
    return existing
  }

  const t = i18n.getFixedT('ru')
  const today = todayISO()
  const settings: Settings = { ...DEFAULT_SETTINGS, measurementFields: t('seed.measurements', { returnObjects: true }) as string[] }

  await db.transaction('rw', db.tables, async () => {
    await db.settings.put(settings)
    await db.spheres.bulkPut(
      SPHERES.map((s, i): Sphere => ({ id: `sph-${s.key}`, name: t(`seed.spheres.${s.key}`), emoji: s.emoji, color: s.color, order: i })),
    )
    await db.exams.bulkPut([
      { id: 'sat', name: 'SAT', date: '2027-03-13', target: 1500, weeklyHoursGoal: 8 },
      { id: 'ielts', name: 'IELTS', date: '2027-02-20', target: 7.5, weeklyHoursGoal: 6 },
    ])
    await db.topics.bulkPut([...topics('sat', SAT), ...topics('ielts', IELTS)])
    await db.projects.bulkPut(
      PROJECTS.map((p, i) => ({
        id: `prj-${p.key}`, name: t(`seed.projects.${p.key}`), type: p.type, status: 'active' as const,
        color: p.color, links: [], order: i, createdAt: today,
      })),
    )
    await db.workoutTypes.bulkPut(WORKOUT_TYPES.map((k) => ({ id: `wt-${k}`, name: t(`seed.workoutTypes.${k}`) })))
  })
  await seedFinCategories('ru')
  return settings
}

/**
 * Переводит предзаполненные названия на выбранный язык.
 * Вызывается на первом шаге онбординга, когда пользователь выбирает язык.
 */
export async function localizeSeed(lang: Lang) {
  const t = i18n.getFixedT(lang)
  await db.transaction('rw', db.tables, async () => {
    for (const s of SPHERES) await db.spheres.update(`sph-${s.key}`, { name: t(`seed.spheres.${s.key}`) })
    for (const p of PROJECTS) await db.projects.update(`prj-${p.key}`, { name: t(`seed.projects.${p.key}`) })
    for (const k of WORKOUT_TYPES) await db.workoutTypes.update(`wt-${k}`, { name: t(`seed.workoutTypes.${k}`) })
    for (const c of FIN_CATEGORIES) await db.finCategories.update(`fc-${c.key}`, { name: t(`seed.fin.${c.key}`) })
    await db.settings.update('main', { measurementFields: t('seed.measurements', { returnObjects: true }) as string[] })
  })
}

/** Категории доходов и расходов. */
const FIN_CATEGORIES = [
  { key: 'food', emoji: '🛒', type: 'expense' },
  { key: 'cafe', emoji: '☕', type: 'expense' },
  { key: 'transport', emoji: '🚕', type: 'expense' },
  { key: 'shopping', emoji: '🛍️', type: 'expense' },
  { key: 'beauty', emoji: '💅', type: 'expense' },
  { key: 'study', emoji: '📚', type: 'expense' },
  { key: 'fun', emoji: '🎬', type: 'expense' },
  { key: 'gifts', emoji: '🎁', type: 'expense' },
  { key: 'subscriptions', emoji: '📱', type: 'expense' },
  { key: 'health', emoji: '💊', type: 'expense' },
  { key: 'otherExp', emoji: '📦', type: 'expense' },
  { key: 'salary', emoji: '💼', type: 'income' },
  { key: 'allowance', emoji: '👛', type: 'income' },
  { key: 'gift', emoji: '🎉', type: 'income' },
  { key: 'side', emoji: '✨', type: 'income' },
  { key: 'otherInc', emoji: '➕', type: 'income' },
] as const

export async function seedFinCategories(lang: Lang) {
  if ((await db.finCategories.count()) > 0) return
  const t = i18n.getFixedT(lang)
  await db.finCategories.bulkPut(
    FIN_CATEGORIES.map((c, i) => ({ id: `fc-${c.key}`, name: t(`seed.fin.${c.key}`), emoji: c.emoji, type: c.type, order: i })),
  )
}
