/* ==========================================================
   Воскресный обзор недели:
   сводка недели (авто) → что получилось / нет / урок / фокус →
   колесо баланса → план следующей недели (3 цели, часы SAT/IELTS, тренировки)
   → напоминание о бэкапе.
   Цели и план недели потом видны на главном экране.
   ========================================================== */
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import type { ISODate, WeeklyReview as Review } from '../../db/types'
import { useSettings } from '../../lib/store'
import { addDaysISO, fmt, fromISO, todayISO, weekStartISO } from '../../lib/dates'
import { fmtMinutes } from '../../lib/hours'
import { num } from '../../lib/units'
import { weekSummary } from '../../lib/weekSummary'
import { Header } from '../../components/ui'
import { RateSheet, useWheel } from '../goals/Spheres'

/** Какую неделю подводим: в воскресенье — текущую, в понедельник — прошлую. */
export function reviewWeek(today = todayISO()): ISODate {
  const dow = fromISO(today).getDay()
  return dow === 1 ? addDaysISO(weekStartISO(today), -7) : weekStartISO(today)
}

/** План на неделю, начинающуюся в monday (составлен в обзоре предыдущей недели). */
export function usePlanForWeek(monday: ISODate) {
  return useLiveQuery(() => db.weeklyReviews.get(addDaysISO(monday, -7)), [monday])
}

export function WeeklyReview() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const s = useSettings()
  const monday = reviewWeek()
  const summary = useLiveQuery(() => weekSummary(monday), [monday])
  const existing = useLiveQuery(() => db.weeklyReviews.get(monday).then((r) => r ?? null), [monday])
  const spheres = useLiveQuery(() => db.spheres.orderBy('order').toArray(), []) ?? []
  const { last } = useWheel()
  const [f, setF] = useState<Review>({ weekStart: monday, top3: ['', '', ''], plan: {} })
  const [rateOpen, setRateOpen] = useState(false)
  const tf = t as unknown as Parameters<typeof fmtMinutes>[1]

  // Подставляем сохранённое и текущие недельные цели часов из экзаменов.
  useEffect(() => {
    if (existing === undefined) return
    if (existing) { setF({ ...existing, top3: [...existing.top3, '', '', ''].slice(0, 3) }); return }
    db.exams.toArray().then((ex) => setF((p) => ({
      ...p, plan: { sat: ex.find((e) => e.id === 'sat')?.weeklyHoursGoal, ielts: ex.find((e) => e.id === 'ielts')?.weeklyHoursGoal },
    })))
  }, [existing])

  const set = (p: Partial<Review>) => setF((x) => ({ ...x, ...p }))
  const wheelDone = !!last && last.date >= monday

  async function finish() {
    const rec: Review = { ...f, top3: f.top3.map((x) => x.trim()).filter(Boolean), doneAt: new Date().toISOString() }
    await db.weeklyReviews.put(rec)
    // План часов становится недельной целью экзаменов.
    if (f.plan.sat) await db.exams.update('sat', { weeklyHoursGoal: f.plan.sat })
    if (f.plan.ielts) await db.exams.update('ielts', { weeklyHoursGoal: f.plan.ielts })
    nav('/today')
  }

  const nextMonday = addDaysISO(monday, 7)
  return (
    <div className="screen">
      <Header title={t('reflection.review')} back />
      <div className="muted small" style={{ margin: '-10px 0 14px' }}>
        {fmt(monday, s.lang, 'd MMM')} – {fmt(addDaysISO(monday, 6), s.lang, 'd MMM')}
      </div>

      {/* 1. Сводка */}
      <div className="card neon">
        <div className="muted small" style={{ marginBottom: 10 }}>{t('reflection.summary')}</div>
        {summary && (
          <div className="sum-grid">
            <div><b>{summary.workouts}</b><span>{t('reflection.sumWorkouts')}</span></div>
            <div><b>{fmtMinutes(summary.studyMin, tf)}</b><span>{t('reflection.sumStudy')}</span></div>
            <div><b>{summary.habitsPct ?? '—'}{summary.habitsPct !== null && '%'}</b><span>{t('reflection.sumHabits')}</span></div>
            <div><b>{summary.tasksDone}/{summary.tasksTotal}</b><span>{t('reflection.sumTasks')}</span></div>
          </div>
        )}
      </div>

      {/* 2. Вопросы */}
      <div className="stack" style={{ marginTop: 14 }}>
        {(['went', 'didnt', 'lesson', 'focus'] as const).map((k) => (
          <div key={k} className="field">
            <label>{t(`reflection.${k}`)}</label>
            <textarea value={f[k] ?? ''} onChange={(e) => set({ [k]: e.target.value })} style={{ minHeight: 64 }} />
          </div>
        ))}
      </div>

      {/* 3. Колесо */}
      <div className="section-title">{t('reflection.wheelStep')}</div>
      <button className={'card spread' + (wheelDone ? '' : ' neon')} style={{ width: '100%' }} onClick={() => setRateOpen(true)}>
        <span>{wheelDone ? t('reflection.wheelRated') : t('spheres.rate')}</span>
        <span className="pink">→</span>
      </button>

      {/* 4. План недели */}
      <div className="section-title">{t('reflection.planStep')} · {fmt(nextMonday, s.lang, 'd MMM')}</div>
      <div className="card stack">
        <div className="field">
          <label>{t('reflection.top3')}</label>
          {[0, 1, 2].map((i) => (
            <input key={i} value={f.top3[i] ?? ''} placeholder={t('reflection.goalN', { n: i + 1 })}
              onChange={(e) => { const top3 = [...f.top3]; top3[i] = e.target.value; set({ top3 }) }} />
          ))}
        </div>
        <div className="field">
          <label>{t('reflection.planHours')}</label>
          <div className="row">
            {([['sat', 'SAT, ч'], ['ielts', 'IELTS, ч'], ['workouts', t('reflection.planWorkouts')]] as const).map(([k, label]) => (
              <div key={k} className="field grow">
                <label className="dim">{label}</label>
                <input inputMode="decimal" value={f.plan[k] ?? ''} onChange={(e) => set({ plan: { ...f.plan, [k]: num(e.target.value) } })} />
              </div>
            ))}
          </div>
        </div>
        <Link to="/calendar" className="btn ghost" style={{ alignSelf: 'flex-start', paddingLeft: 0 }}>🗓 {t('reflection.spreadTasks')} →</Link>
      </div>

      {/* 5. Бэкап */}
      <div className="section-title">💾 {t('reflection.backup')}</div>
      <div className="card spread">
        <span className="muted small" style={{ lineHeight: 1.45 }}>
          {s.lastBackup ? t('reflection.backupText', { date: fmt(s.lastBackup.slice(0, 10), s.lang, 'd MMMM') }) : t('reflection.backupNever')}
        </span>
        <Link to="/more/settings" className="btn" style={{ flex: 'none' }}>{t('reflection.backupGo')}</Link>
      </div>

      <button className="btn primary block" style={{ marginTop: 22, minHeight: 54 }} onClick={finish}>{t('reflection.finish')}</button>
      {existing?.doneAt && <div className="muted small" style={{ textAlign: 'center', marginTop: 8 }}>{t('reflection.done')}</div>}
      <RateSheet open={rateOpen} spheres={spheres} onClose={() => setRateOpen(false)} />
    </div>
  )
}
