/* ==========================================================
   «Сегодня» — главный экран.
   Этап 1: счётчик челленджа, отсчёт до экзаменов, фраза дня.
   Привычки, задачи, дедлайны, «Сейчас/Дальше» — этап 2.
   ========================================================== */
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { useSettings } from '../../lib/store'
import { getChallenge, quoteOfDay } from '../../lib/challenge'
import { daysBetween, fmt, todayISO } from '../../lib/dates'
import { Logo, ProgressBar } from '../../components/ui'

export function TodayScreen() {
  const { t } = useTranslation()
  const s = useSettings()
  const c = getChallenge(s)
  const exams = useLiveQuery(() => db.exams.toArray().then((a) => a.sort((x, y) => (x.id < y.id ? 1 : -1))), []) ?? []
  const myQuotes = useLiveQuery(() => db.quotes.toArray(), []) ?? []
  const builtin = t('quotes', { returnObjects: true }) as string[]
  const quote = quoteOfDay([...builtin, ...myQuotes.map((q) => q.text)])
  const today = todayISO()

  return (
    <div className="screen">
      <div className="row" style={{ marginBottom: 18 }}>
        <Logo size={40} />
        <div>
          <div style={{ fontWeight: 800, fontSize: 20 }}>{t('app.name')}</div>
          <div className="blue small" style={{ textShadow: 'var(--glow-blue)' }}>{t('app.tagline')}</div>
        </div>
        <div className="grow" />
        <div className="muted small">{fmt(today, s.lang, 'EEEE, d MMM')}</div>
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
        {c.phase === 'finished' && <div className="big-num neon-text" style={{ fontSize: 34 }}>{t('today.finished')}</div>}
      </div>

      {/* Плашки экзаменов */}
      <div className="row" style={{ marginTop: 12 }}>
        {exams.map((e) => {
          const d = daysBetween(today, e.date)
          return (
            <div key={e.id} className="card tight grow">
              {d > 0 && (
                <>
                  <div className="muted small">{t('today.examIn', { exam: e.name })}</div>
                  <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>{t('common.days', { count: d })}</div>
                  <div className="blue small">{fmt(e.date, s.lang)}</div>
                </>
              )}
              {d === 0 && <div className="neon-text" style={{ fontWeight: 700 }}>{t('today.examToday', { exam: e.name })}</div>}
              {d < 0 && <div className="muted">{t('today.examPassed', { exam: e.name })}</div>}
            </div>
          )
        })}
      </div>

      {/* Фраза дня */}
      <div className="section-title">{t('today.quoteOfDay')}</div>
      <div className="card" style={{ fontSize: 18, lineHeight: 1.45, fontWeight: 500 }}>
        <span className="pink" style={{ fontSize: 26, lineHeight: 0, verticalAlign: '-6px', marginRight: 4 }}>“</span>
        {quote}
      </div>
    </div>
  )
}
