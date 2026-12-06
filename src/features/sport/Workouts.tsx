/* Тренировки: итоги недели, шаги, график по неделям, журнал. */
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import type { Workout } from '../../db/types'
import { useSettings } from '../../lib/store'
import { addDaysISO, fmt, todayISO, weekStartISO } from '../../lib/dates'
import { num } from '../../lib/units'
import { BarChart } from '../../components/charts'
import { Icon } from '../../components/Icon'
import { WorkoutSheet } from './WorkoutSheet'

export function Workouts() {
  const { t } = useTranslation()
  const s = useSettings()
  const [params, setParams] = useSearchParams()
  const today = todayISO()
  const workouts = useLiveQuery(() => db.workouts.orderBy('date').reverse().toArray(), []) ?? []
  const steps = useLiveQuery(() => db.steps.where('date').aboveOrEqual(addDaysISO(today, -6)).toArray(), [today]) ?? []
  const [open, setOpen] = useState(false)
  const [edit, setEdit] = useState<Workout | undefined>()

  // «+ Тренировка» с главного экрана открывает шторку сразу.
  useEffect(() => {
    if (params.get('add')) { setEdit(undefined); setOpen(true); setParams({}, { replace: true }) }
  }, [params, setParams])

  const week = weekStartISO(today)
  const thisWeek = workouts.filter((w) => w.date >= week)
  const minutes = thisWeek.reduce((a, w) => a + w.duration, 0)

  // Последние 8 недель
  const weeks = Array.from({ length: 8 }, (_, i) => addDaysISO(week, (i - 7) * 7))
  const perWeek = weeks.map((ws) => workouts.filter((w) => w.date >= ws && w.date < addDaysISO(ws, 7)).length)

  const days7 = Array.from({ length: 7 }, (_, i) => addDaysISO(today, i - 6))
  const stepsToday = steps.find((x) => x.date === today)?.count
  const wd = t('weekdaysShort', { returnObjects: true }) as string[]

  return (
    <div>
      <div className="row" style={{ alignItems: 'stretch' }}>
        <div className="card grow">
          <div className="muted small">{t('sport.thisWeek')}</div>
          <div style={{ fontSize: 30, fontWeight: 800, marginTop: 4 }} className="neon-text">{thisWeek.length}</div>
          <div className="muted small">{t('sport.minutes', { count: minutes })}</div>
        </div>
        <div className="card grow">
          <div className="muted small">{t('sport.stepsToday')}</div>
          <input inputMode="numeric" defaultValue={stepsToday ?? ''} key={stepsToday ?? 'none'} placeholder="0"
            style={{ fontSize: 26, fontWeight: 800, background: 'transparent', border: 0, padding: 0, marginTop: 2, boxShadow: 'none' }}
            onBlur={(e) => { const n = num(e.target.value); if (n !== undefined) db.steps.put({ date: today, count: Math.round(n) }) }} />
        </div>
      </div>

      <button className="btn primary block" style={{ marginTop: 12 }} onClick={() => { setEdit(undefined); setOpen(true) }}>
        <Icon name="plus" size={20} /> {t('sport.addWorkout')}
      </button>

      {steps.length > 0 && (
        <>
          <div className="section-title">{t('sport.stepsWeek')}</div>
          <div className="card">
            <BarChart labels={days7.map((d) => wd[new Date(d + 'T12:00').getDay()])} values={days7.map((d) => steps.find((x) => x.date === d)?.count ?? 0)} color="#3DA9FC" />
          </div>
        </>
      )}

      {workouts.length > 0 && (
        <>
          <div className="section-title">{t('sport.perWeek')}</div>
          <div className="card"><BarChart labels={weeks.map((w) => fmt(w, s.lang, 'd.MM'))} values={perWeek} /></div>
        </>
      )}

      <div className="section-title">{t('sport.workouts')}</div>
      {workouts.length === 0 ? <div className="card empty">{t('sport.noWorkouts')}</div> : (
        <div className="list">
          {workouts.slice(0, 60).map((w) => (
            <button key={w.id} className="list-row" onClick={() => { setEdit(w); setOpen(true) }}>
              <span className="pink"><Icon name="run" /></span>
              <span className="grow">
                <div style={{ fontWeight: 600 }}>{w.type}</div>
                <div className="muted small">
                  {fmt(w.date, s.lang, 'd MMM, EEE')} · {t('sport.minutes', { count: w.duration })}
                  {w.exercises.length > 0 && ` · 💪 ${w.exercises.length}`}
                </div>
              </span>
              <span className="small pink" style={{ letterSpacing: -1 }}>{'●'.repeat(w.intensity)}<span className="dim">{'●'.repeat(5 - w.intensity)}</span></span>
            </button>
          ))}
        </div>
      )}
      <WorkoutSheet open={open} workout={edit} onClose={() => setOpen(false)} />
    </div>
  )
}
