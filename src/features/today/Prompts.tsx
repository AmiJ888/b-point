/* Подсказки на главном: вечерний чек-ин (после 18:00), воскресный обзор, цели недели. */
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { fromISO, todayISO, weekStartISO } from '../../lib/dates'
import { reviewWeek, usePlanForWeek } from '../reflection/WeeklyReview'

export function TodayPrompts() {
  const { t } = useTranslation()
  const today = todayISO()
  const checkin = useLiveQuery(() => db.checkins.get(today).then((x) => x ?? null), [today])
  const review = useLiveQuery(() => db.weeklyReviews.get(reviewWeek(today)).then((x) => x ?? null), [today])
  const plan = usePlanForWeek(weekStartISO(today))
  const dow = fromISO(today).getDay()
  const evening = new Date().getHours() >= 18

  return (
    <>
      {(dow === 0 || dow === 1) && review === null && (
        <Link to="/review" className="card neon spread" style={{ display: 'flex', marginTop: 12 }}>
          <span><div style={{ fontWeight: 700 }}>🗓 {t('reflection.sundayTitle')}</div><div className="muted small">{t('reflection.sundayCta')}</div></span>
          <span className="pink">→</span>
        </Link>
      )}
      {evening && checkin === null && (
        <Link to="/more/reflection" className="card spread" style={{ display: 'flex', marginTop: 12, borderColor: 'rgba(61,169,252,0.4)' }}>
          <span><div style={{ fontWeight: 700 }}>🌙 {t('reflection.eveningTitle')}</div><div className="muted small">{t('reflection.eveningCta')}</div></span>
          <span className="blue">→</span>
        </Link>
      )}
      {plan && plan.top3.length > 0 && (
        <div className="card" style={{ marginTop: 12 }}>
          <div className="pink small" style={{ fontWeight: 700, marginBottom: 6 }}>🎯 {t('reflection.weekGoals')}</div>
          {plan.top3.map((g, i) => <div key={i} style={{ padding: '3px 0' }}>{i + 1}. {g}</div>)}
        </div>
      )}
    </>
  )
}
