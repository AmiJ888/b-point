/* ==========================================================
   Один день: «Список» (всё за день) и «По часам» (план дня).
   Листается стрелками на соседние дни.
   ========================================================== */
import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import type { CalendarEvent, Task } from '../../db/types'
import { useSettings } from '../../lib/store'
import { getChallenge } from '../../lib/challenge'
import { addDaysISO, fmt, todayISO } from '../../lib/dates'
import { fmtMinutes } from '../../lib/hours'
import { showWeight } from '../../lib/units'
import { Header, Segmented } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { TaskList } from '../tasks/TaskList'
import { TaskSheet } from '../tasks/TaskSheet'
import { dayInfo, useCalendarData } from './calendarData'
import { DayPlan } from './DayPlan'
import { EventSheet } from './EventSheet'
import { TemplatesSheet } from './TemplatesSheet'

type View = 'list' | 'timeline'

/** Перенести невыполненные задачи дня на следующий день. */
export async function moveUndoneToTomorrow(date: string) {
  const undone = await db.tasks.where('date').equals(date).filter((x) => !x.done).toArray()
  const next = addDaysISO(date, 1)
  await Promise.all(undone.map((x) => db.tasks.update(x.id, { date: next })))
  return undone.length
}

export function DayScreen() {
  const { date = todayISO() } = useParams()
  const [params, setParams] = useSearchParams()
  const { t } = useTranslation()
  const nav = useNavigate()
  const s = useSettings()
  const data = useCalendarData()
  const view = (params.get('view') as View) || 'list'
  const [evOpen, setEvOpen] = useState(false)
  const [evEdit, setEvEdit] = useState<CalendarEvent | undefined>()
  const [taskOpen, setTaskOpen] = useState(false)
  const [taskEdit, setTaskEdit] = useState<Task | undefined>()
  const [tplOpen, setTplOpen] = useState(false)
  const [moved, setMoved] = useState<number | null>(null)
  const exams = useLiveQuery(() => db.exams.toArray(), []) ?? []
  const topics = useLiveQuery(() => db.topics.toArray(), []) ?? []
  const tf = t as unknown as Parameters<typeof fmtMinutes>[1]

  if (!data) return <div className="screen" />
  const info = dayInfo(data, date)
  const c = getChallenge(s, date)
  const today = todayISO()
  const go = (d: number) => nav(`/day/${addDaysISO(date, d)}?view=${view}`, { replace: true })
  const sphereColor = (id?: string) => data.spheres.find((x) => x.id === id)?.color ?? '#9A9AA5'
  const undone = info.tasks.filter((x) => !x.done).length
  const isEmpty = !info.events.length && !info.ranges.length && !info.deadlines.length && !info.tasks.length
    && !info.workouts.length && !info.sessions.length && !info.milestones.length && !info.weight && !info.exams.length && date !== s.challengeEnd

  const title = fmt(date, s.lang, 'd MMMM')
  return (
    <div className="screen">
      <Header title={title} back right={
        <div className="row" style={{ gap: 0 }}>
          <button className="icon-btn" onClick={() => go(-1)} aria-label="prev"><Icon name="back" /></button>
          <button className="icon-btn" onClick={() => go(1)} aria-label="next"><Icon name="chevron" /></button>
        </div>
      } />
      <div className="muted small" style={{ margin: '-10px 0 12px' }}>
        {fmt(date, s.lang, 'EEEE')}{c.phase === 'active' && ` · ${t('calendar.challengeDay', { day: c.day })}`}
      </div>

      <Segmented<View> value={view} onChange={(v) => setParams({ view: v }, { replace: true })}
        options={[{ value: 'list', label: t('calendar.list') }, { value: 'timeline', label: t('calendar.timeline') }]} />

      <div className="row" style={{ margin: '12px 0' }}>
        <button className="btn grow" onClick={() => { setEvEdit(undefined); setEvOpen(true) }}><Icon name="calendar" size={20} /> {t('common.add')}</button>
        <button className="btn grow" onClick={() => { setTaskEdit(undefined); setTaskOpen(true) }}><Icon name="plus" size={20} /> {t('quick.task')}</button>
        {view === 'timeline' && <button className="btn" onClick={() => setTplOpen(true)} aria-label={t('plan.templates')}>📋</button>}
      </div>

      {view === 'timeline' ? <DayPlan date={date} sessions={info.sessions} /> : (
        <div>
          {/* Экзамены и фиксация версии — неоном */}
          {info.exams.map((e) => <div key={e.id} className="card neon neon-text" style={{ fontWeight: 800, marginBottom: 10 }}>🎯 {t('calendar.exam')}: {e.name}</div>)}
          {date === s.challengeEnd && <div className="card neon neon-text" style={{ fontWeight: 800, marginBottom: 10 }}>🔒 {t('calendar.finale')}</div>}

          {info.ranges.map((r) => (
            <div key={r.id} className="card tight row" style={{ marginBottom: 8, borderColor: r.color }}>
              <span style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, background: r.color }} />
              <span className="grow">{r.title}</span>
              <span className="muted small">{fmt(r.start, s.lang, 'd MMM')} – {fmt(r.end, s.lang, 'd MMM')}</span>
            </div>
          ))}

          {info.events.length > 0 && (
            <>
              <div className="section-title">{t('calendar.events')}</div>
              <div className="list">
                {info.events.sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99')).map((e) => (
                  <button key={e.id} className="list-row" onClick={() => { setEvEdit(e); setEvOpen(true) }}>
                    <span style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, background: sphereColor(e.sphereId) }} />
                    <span className="muted small" style={{ width: 44 }}>{e.time ?? ''}</span>
                    <span className="grow">
                      <div>{e.title}</div>
                      <div className="dim small">{t(`calendar.kinds.${e.kind}`)}{e.repeat !== 'none' && ` · ↻ ${t(`calendar.repeats.${e.repeat}`)}`}</div>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          {info.milestones.length > 0 && (
            <>
              <div className="section-title">{t('spheres.milestones')}</div>
              <div className="list">
                {info.milestones.map((m) => (
                  <button key={m.id} className="list-row" onClick={() => db.milestones.update(m.id, { done: !m.done })}>
                    <span style={{ color: m.color }}>{m.done ? '◆' : '◇'}</span>
                    <span className="grow" style={{ textDecoration: m.done ? 'line-through' : undefined }}>{m.title}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {info.deadlines.length > 0 && (
            <>
              <div className="section-title">{t('calendar.deadlines')}</div>
              <div className="list">
                {info.deadlines.map((x) => (
                  <div key={x.id} className="list-row"><span style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, background: x.color }} /><span className="grow">⏳ {x.title}</span></div>
                ))}
              </div>
            </>
          )}

          {info.tasks.length > 0 && (
            <>
              <div className="section-title">{t('calendar.tasks')}</div>
              <TaskList tasks={info.tasks} onEdit={(x) => { setTaskEdit(x); setTaskOpen(true) }} />
              {undone > 0 && date <= today && (
                <button className="btn ghost block" onClick={async () => setMoved(await moveUndoneToTomorrow(date))}>→ {t('plan.moveUndone')}</button>
              )}
              {moved !== null && <div className="muted small" style={{ textAlign: 'center' }}>{t('plan.moved', { count: moved })}</div>}
            </>
          )}

          {info.workouts.length > 0 && (
            <>
              <div className="section-title">{t('calendar.workouts')}</div>
              <div className="list">
                {info.workouts.map((w) => (
                  <div key={w.id} className="list-row"><span style={{ color: '#3DDC97' }}><Icon name="run" /></span><span className="grow">{w.type}</span><span className="muted small">{t('sport.minutes', { count: w.duration })}</span></div>
                ))}
              </div>
            </>
          )}

          {info.sessions.length > 0 && (
            <>
              <div className="spread">
                <div className="section-title">{t('calendar.focus')}</div>
                <span className="blue small" style={{ fontWeight: 700 }}>{fmtMinutes(info.studyMin, tf)}</span>
              </div>
              <div className="list">
                {info.sessions.map((x) => {
                  const st = new Date(x.start); const en = new Date(x.end)
                  const hm = (d: Date) => d.toLocaleTimeString(s.lang, { hour: '2-digit', minute: '2-digit' })
                  return (
                    <div key={x.id} className="list-row">
                      <span className="blue">📚</span>
                      <span className="grow">
                        <div>{exams.find((e) => e.id === x.examId)?.name ?? '—'}{x.topicId && ` · ${topics.find((tp) => tp.id === x.topicId)?.name ?? ''}`}</div>
                        <div className="muted small">{hm(st)}–{hm(en)}</div>
                      </span>
                      <span style={{ fontWeight: 700 }}>{t('exams.m', { m: x.minutes })}</span>
                      <button className="icon-btn dim" onClick={() => confirm(t('exams.deleteSession')) && db.focusSessions.delete(x.id)} aria-label={t('common.delete')}><Icon name="trash" size={18} /></button>
                    </div>
                  )
                })}
              </div>
              <div className="muted small" style={{ textAlign: 'right', margin: '6px 4px' }}>{t('calendar.studyTotal', { time: fmtMinutes(info.studyMin, tf) })}</div>
            </>
          )}

          {info.weight && (
            <>
              <div className="section-title">{t('calendar.weight')}</div>
              <div className="card tight">⚖️ {showWeight(info.weight.value, s)} {t(`units.${s.weightUnit}`)}</div>
            </>
          )}

          {isEmpty && <div className="card empty">{t('calendar.nothing')}</div>}
        </div>
      )}

      <EventSheet open={evOpen} event={evEdit} date={date} onClose={() => setEvOpen(false)} />
      <TaskSheet open={taskOpen} task={taskEdit} defaults={{ date }} onClose={() => setTaskOpen(false)} />
      <TemplatesSheet open={tplOpen} date={date} onClose={() => setTplOpen(false)} />
    </div>
  )
}
