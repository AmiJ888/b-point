/* ==========================================================
   Достижения: список бейджей и условия их получения.
   Проверка идёт по данным в базе; новые бейджи сохраняются в таблицу
   achievements и показываются с анимацией.
   Чтобы добавить новый бейдж: допиши его сюда + название в i18n (achievements.items).
   ========================================================== */
import { db } from '../../db/db'
import { getChallenge } from '../../lib/challenge'
import { addDaysISO, todayISO } from '../../lib/dates'
import { bestStreak, dayRatio, logSet } from '../../lib/habits'

export const BADGES = [
  { id: 'firstStep', icon: '🚀' },
  { id: 'week1', icon: '🌱' },
  { id: 'days30', icon: '🔥' },
  { id: 'days60', icon: '⚡' },
  { id: 'days90', icon: '👑' },
  { id: 'perfect7', icon: '💎' },
  { id: 'streak21', icon: '🧬' },
  { id: 'focus1', icon: '🎯' },
  { id: 'hours50', icon: '📚' },
  { id: 'hours100', icon: '🧠' },
  { id: 'workouts10', icon: '💪' },
  { id: 'workouts30', icon: '🏆' },
  { id: 'mock1', icon: '📝' },
  { id: 'improved', icon: '📈' },
  { id: 'targetHit', icon: '🥇' },
  { id: 'projectDone', icon: '✅' },
  { id: 'sundays4', icon: '🗓' },
  { id: 'checkins7', icon: '🌙' },
  { id: 'journal10', icon: '📓' },
  { id: 'vision5', icon: '🖼' },
  { id: 'saver', icon: '💰' },
  { id: 'milestones10', icon: '🪜' },
] as const

export type BadgeId = (typeof BADGES)[number]['id']

/** Какие бейджи заслужены по текущим данным. */
export async function earnedBadges(): Promise<BadgeId[]> {
  const today = todayISO()
  const [settings, habits, logs, sessions, workouts, mocks, exams, projects, reviews, checkins, notes, vision, finGoals, milestones] = await Promise.all([
    db.settings.get('main'), db.habits.toArray(), db.habitLogs.toArray(), db.focusSessions.toArray(), db.workouts.count(),
    db.mockTests.orderBy('date').toArray(), db.exams.toArray(), db.projects.toArray(), db.weeklyReviews.orderBy('weekStart').toArray(),
    db.checkins.count(), db.notes.filter((n) => !!n.text.trim()).count(), db.visionCards.count(), db.finGoals.toArray(), db.milestones.filter((m) => m.done).count(),
  ])
  if (!settings?.onboarded) return []
  const out: BadgeId[] = []
  const c = getChallenge(settings)
  if (c.phase !== 'before') out.push('firstStep')
  if (c.day >= 7) out.push('week1')
  if (c.day >= 30) out.push('days30')
  if (c.day >= 60) out.push('days60')
  if (c.phase === 'finished' || today >= settings.challengeEnd) out.push('days90')

  // 7 «идеальных» дней подряд (все запланированные привычки выполнены)
  const done = logSet(logs)
  let run = 0; let best = 0
  for (let d = settings.challengeStart; d <= today; d = addDaysISO(d, 1)) {
    const r = dayRatio(habits, done, d)
    if (r === 1) best = Math.max(best, ++run)
    else if (r !== null && d !== today) run = 0
  }
  if (best >= 7) out.push('perfect7')
  if (habits.some((h) => bestStreak(h, done, today) >= 21)) out.push('streak21')

  const hours = sessions.reduce((a, s) => a + s.minutes, 0) / 60
  if (sessions.length) out.push('focus1')
  if (hours >= 50) out.push('hours50')
  if (hours >= 100) out.push('hours100')
  if (workouts >= 10) out.push('workouts10')
  if (workouts >= 30) out.push('workouts30')

  if (mocks.length) out.push('mock1')
  for (const e of exams) {
    const m = mocks.filter((x) => x.examId === e.id)
    if (m.length > 1 && m.slice(1).some((x) => x.total > m[0].total)) out.push('improved')
    if (m.some((x) => x.total >= e.target)) out.push('targetHit')
  }
  if (projects.some((p) => p.status === 'done')) out.push('projectDone')

  // 4 недельных обзора подряд
  let streak = 0; let bestW = 0
  reviews.forEach((r, i) => {
    streak = i && addDaysISO(reviews[i - 1].weekStart, 7) === r.weekStart ? streak + 1 : 1
    bestW = Math.max(bestW, streak)
  })
  if (bestW >= 4) out.push('sundays4')
  if (checkins >= 7) out.push('checkins7')
  if (notes >= 10) out.push('journal10')
  if (vision >= 5) out.push('vision5')
  if (finGoals.some((g) => g.saved >= g.target)) out.push('saver')
  if (milestones >= 10) out.push('milestones10')
  return [...new Set(out)]
}
