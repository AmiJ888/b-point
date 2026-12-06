/* Блок «Сейчас / Дальше» из плана дня (сам план по часам — этап 5). */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from '../../db/db'
import { todayISO } from '../../lib/dates'

export const minToTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

export function NowNext() {
  const { t } = useTranslation()
  const today = todayISO()
  const blocks = useLiveQuery(() => db.planBlocks.where('date').equals(today).sortBy('start'), [today]) ?? []
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000) // обновляем раз в минуту
    return () => clearInterval(id)
  }, [])
  if (!blocks.length) {
    return <Link to={`/day/${today}?view=timeline`} className="card tight row muted small" style={{ marginTop: 12 }}>🗓 {t('plan.empty')} →</Link>
  }

  const m = now.getHours() * 60 + now.getMinutes()
  const cur = blocks.find((b) => b.start <= m && m < b.end)
  const next = blocks.find((b) => b.start > m)
  if (!cur && !next) return null

  return (
    <Link to={`/day/${today}?view=timeline`} className="row" style={{ marginTop: 12, alignItems: 'stretch' }}>
      {[{ b: cur, label: t('plan.now'), neon: true }, { b: next, label: t('plan.next'), neon: false }].map(({ b, label, neon }) => (
        <div key={label} className={'card tight grow' + (neon && b ? ' neon' : '')}>
          <div className={neon ? 'pink small' : 'blue small'} style={{ fontWeight: 700 }}>{label}</div>
          {b ? (
            <>
              <div style={{ fontWeight: 600, marginTop: 4 }}>{b.title}</div>
              <div className="muted small">{minToTime(b.start)}–{minToTime(b.end)}</div>
            </>
          ) : <div className="dim small" style={{ marginTop: 4 }}>—</div>}
        </div>
      ))}
    </Link>
  )
}
