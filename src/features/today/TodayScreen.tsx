/* ==========================================================
   «Сегодня» — главный экран.
   Счётчик челленджа → экзамены → Сейчас/Дальше → быстрые кнопки →
   привычки → задачи → дедлайны → визуал-борд → фраза дня.
   ========================================================== */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router-dom'
import { db, kvGet } from '../../db/db'
import type { Task } from '../../db/types'
import { useSettings } from '../../lib/store'
import { getChallenge, quoteOfDay } from '../../lib/challenge'
import { daysBetween, fmt, todayISO } from '../../lib/dates'
import { isScheduled, logId } from '../../lib/habits'
import { upcomingDeadlines } from '../../lib/deadlines'
import { Logo, ProgressBar } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { HabitList } from '../habits/HabitList'
import { useHabits } from '../habits/useHabits'
import { TaskList } from '../tasks/TaskList'
import { TaskSheet } from '../tasks/TaskSheet'
import { VisionWidget } from '../vision/VisionWidget'
import { NowNext } from './NowNext'
import { TodayPrompts } from './Prompts'
import { todaysNoteId } from '../journal/notes'

export function TodayScreen() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const s = useSettings()
  const today = todayISO()
  const c = getChallenge(s)

  const exams = useLiveQuery(() => db.exams.toArray().then((a) => a.sort((x, y) => (x.id < y.id ? 1 : -1))), []) ?? []
  const myQuotes = useLiveQuery(() => db.quotes.toArray(), []) ?? []
  const { habits, done } = useHabits()
  const todaysHabits = habits.filter((h) => isScheduled(h, today))
  const doneCount = todaysHabits.filter((h) => done.has(logId(h.id, today))).length

  // Задачи на сегодня: запланированные на сегодня + с дедлайном сегодня + просроченные невыполненные.
  const tasks = useLiveQuery(
    () => db.tasks.filter((x) => x.date === today || x.deadline === today || (!x.done && !!x.date && x.date < today)).toArray()
      .then((a) => a.sort((x, y) => Number(x.done) - Number(y.done) || (x.time ?? '99').localeCompare(y.time ?? '99'))),
    [today],
  ) ?? []
  const deadlines = useLiveQuery(() => upcomingDeadlines(today), [today]) ?? []

  const [taskOpen, setTaskOpen] = useState(false)
  const [editTask, setEditTask] = useState<Task | undefined>()
  const openTask = (task?: Task) => { setEditTask(task); setTaskOpen(true) }

  const manifesto = useLiveQuery(() => kvGet('manifesto', ''), []) ?? ''
  const builtin = t('quotes', { returnObjects: true }) as string[]
  const quote = quoteOfDay([...builtin, ...myQuotes.map((q) => q.text)])

  return (
    <div className="screen">
      <div className="row" style={{ marginBottom: 18 }}>
        <Logo size={42} />
        <div>
          <div style={{ fontWeight: 800, fontSize: 20 }}>{t('app.name')}</div>
          <div className="blue small" style={{ textShadow: 'var(--glow-blue)' }}>{t('app.tagline')}</div>
        </div>
        <div className="grow" />
        <div className="muted small" style={{ textAlign: 'right' }}>{fmt(today, s.lang, 'EEEE')}<br />{fmt(today, s.lang, 'd MMMM')}</div>
      </div>

      {/* Главный счётчик */}
      <div className="card neon" style={{ padding: 20 }}>
        {c.phase === 'before' && (
          <>
            <div className="muted">{t('today.beforeStart')}</div>
            <div className="big-num neon-text" style={{ margin: '8px 0' }}>{t('common.days', { count: c.startsIn })}</div>
          </>
        )}
        {c.phase === 'active' && (
          <>
            <div className="muted">{t('today.untilFreeze')}</div>
            <div className="big-num neon-text" style={{ margin: '10px 0 14px' }}>{t('common.days', { count: c.left })}</div>
            <div className="spread small" style={{ marginBottom: 8 }}>
              <span style={{ fontWeight: 700 }}>{t('today.dayOf', { day: c.day, total: c.total })}</span>
              <span className="muted">{Math.round(c.progress * 100)}%</span>
            </div>
            <ProgressBar value={c.progress} />
          </>
        )}
        {c.phase === 'finished' && (
          <Link to="/finale" className="big-num neon-text" style={{ fontSize: 34, display: 'block' }}>{t('today.finished')} →</Link>
        )}
      </div>

      {/* Экзамены */}
      <div className="row" style={{ marginTop: 12, alignItems: 'stretch' }}>
        {exams.map((e) => {
          const d = daysBetween(today, e.date)
          return (
            <Link to="/track/exams" key={e.id} className="card tight grow">
              {d > 0 && (
                <>
                  <div className="muted small">{t('today.examIn', { exam: e.name })}</div>
                  <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>{t('common.days', { count: d })}</div>
                  <div className="blue small">{fmt(e.date, s.lang)}</div>
                </>
              )}
              {d === 0 && <div className="neon-text" style={{ fontWeight: 700 }}>{t('today.examToday', { exam: e.name })}</div>}
              {d < 0 && <div className="muted">{t('today.examPassed', { exam: e.name })}</div>}
            </Link>
          )
        })}
      </div>

      <TodayPrompts />
      <NowNext />

      {/* Быстрые кнопки */}
      <div className="fab-row" style={{ marginTop: 12 }}>
        <button className="btn" onClick={() => nav('/track/sport?add=1')}><span className="pink"><Icon name="run" /></span>{t('quick.workout')}</button>
        <button className="btn" onClick={() => nav('/focus')}><span className="pink"><Icon name="play" /></span>{t('quick.focus')}</button>
        <button className="btn" onClick={() => openTask()}><span className="pink"><Icon name="plus" /></span>{t('quick.task')}</button>
        <button className="btn" onClick={async () => nav(`/journal/${await todaysNoteId()}`)}><span className="pink"><Icon name="book" /></span>{t('quick.note')}</button>
      </div>

      {/* Привычки */}
      <div className="spread">
        <div className="section-title">{t('habits.today')}</div>
        {todaysHabits.length > 0 && (
          <span className={'small' + (doneCount === todaysHabits.length ? ' neon-text' : ' muted')} style={{ fontWeight: 700 }}>
            {t('habits.doneOf', { done: doneCount, total: todaysHabits.length })}
          </span>
        )}
      </div>
      {todaysHabits.length ? (
        <HabitList habits={todaysHabits} done={done} date={today} />
      ) : (
        <Link to="/track/habits" className="card empty" style={{ display: 'block' }}>{habits.length ? t('habits.noneToday') : t('habits.empty')}</Link>
      )}
      {todaysHabits.length > 0 && doneCount === todaysHabits.length && (
        <div className="neon-text small" style={{ textAlign: 'center', marginTop: 10, fontWeight: 700 }}>🔥 {t('habits.allDone')}</div>
      )}

      {/* Задачи */}
      <div className="spread">
        <div className="section-title">{t('tasks.today')}</div>
        <button className="icon-btn pink" onClick={() => openTask()} aria-label={t('tasks.add')}><Icon name="plus" size={22} /></button>
      </div>
      {tasks.length ? <TaskList tasks={tasks} onEdit={openTask} /> : <div className="card empty">{t('tasks.empty')}</div>}

      {/* Дедлайны */}
      <div className="section-title">{t('tasks.deadlines')}</div>
      {deadlines.length ? (
        <div className="list">
          {deadlines.map((d) => {
            const n = daysBetween(today, d.date)
            return (
              <div key={d.source + d.id} className="list-row">
                <span style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, background: d.color ?? 'var(--pink)' }} />
                <span className="grow">{d.title}</span>
                <span className={n <= 3 ? 'pink small' : 'muted small'} style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                  {n === 0 ? t('common.today') : n === 1 ? t('common.tomorrow') : fmt(d.date, s.lang, 'd MMM')}
                </span>
              </div>
            )
          })}
        </div>
      ) : <div className="card empty">{t('tasks.noDeadlines')}</div>}

      {/* Версия 2.0 */}
      <Link to="/goals/pointB" className="card version-card" style={{ display: 'block', marginTop: 12 }}>
        <div className="spread">
          <span className="neon-text" style={{ fontWeight: 800 }}>✦ {t('pointB.card')}</span>
          <span className="blue small">{fmt(s.challengeEnd, s.lang, 'd MMMM')}</span>
        </div>
        <div className={manifesto ? '' : 'muted small'} style={{ marginTop: 8, lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {manifesto || t('pointB.empty')}
        </div>
      </Link>

      <VisionWidget />

      {/* Фраза дня */}
      <div className="section-title">{t('today.quoteOfDay')}</div>
      <div className="card" style={{ fontSize: 18, lineHeight: 1.45, fontWeight: 500 }}>
        <span className="pink" style={{ fontSize: 26, lineHeight: 0, verticalAlign: '-6px', marginRight: 4 }}>“</span>
        {quote}
      </div>

      <TaskSheet open={taskOpen} task={editTask} onClose={() => setTaskOpen(false)} />
    </div>
  )
}
