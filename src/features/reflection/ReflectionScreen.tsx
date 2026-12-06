/* «Рефлексия»: вечерний чек-ин и обзор недели (с архивом прошлых недель). */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { useSettings } from '../../lib/store'
import { fmt } from '../../lib/dates'
import { Header, Segmented } from '../../components/ui'
import { CheckinForm, CheckinHistory } from './Checkin'

type Tab = 'checkin' | 'review'

export function ReflectionScreen() {
  const { t } = useTranslation()
  const s = useSettings()
  const [tab, setTab] = useState<Tab>('checkin')
  const reviews = useLiveQuery(() => db.weeklyReviews.orderBy('weekStart').reverse().toArray(), []) ?? []
  return (
    <div className="screen">
      <Header title={t('more.reflection')} back />
      <Segmented<Tab> value={tab} onChange={setTab} options={[{ value: 'checkin', label: t('reflection.checkin') }, { value: 'review', label: t('reflection.review') }]} />
      <div style={{ marginTop: 16 }}>
        {tab === 'checkin' ? (
          <>
            <div className="card"><div style={{ fontWeight: 700, marginBottom: 12 }}>🌙 {t('reflection.eveningTitle')}</div><CheckinForm /></div>
            <div className="section-title">{t('reflection.history')}</div>
            <CheckinHistory />
          </>
        ) : (
          <>
            <Link to="/review" className="card neon spread" style={{ display: 'flex' }}>
              <span><div style={{ fontWeight: 700 }}>{t('reflection.sundayTitle')}</div><div className="muted small">{t('reflection.sundayCta')}</div></span>
              <span className="pink">→</span>
            </Link>
            {reviews.length > 0 && <div className="section-title">{t('reflection.pastReviews')}</div>}
            <div className="stack">
              {reviews.map((r) => (
                <div key={r.weekStart} className="card">
                  <div className="muted small" style={{ marginBottom: 6 }}>{t('reflection.weekOf', { date: fmt(r.weekStart, s.lang, 'd MMMM') })}</div>
                  {r.went && <div className="small">✅ {r.went}</div>}
                  {r.didnt && <div className="small">↺ {r.didnt}</div>}
                  {r.lesson && <div className="small blue">💡 {r.lesson}</div>}
                  {r.top3.length > 0 && <div className="small pink" style={{ marginTop: 4 }}>🎯 {r.top3.join(' · ')}</div>}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
