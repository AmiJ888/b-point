/* Следит за данными и выдаёт новые бейджи с короткой неоновой анимацией. */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { BADGES, earnedBadges, type BadgeId } from './achievements'

export function AchievementWatcher() {
  const { t } = useTranslation()
  const earned = useLiveQuery(() => earnedBadges(), [])
  const [queue, setQueue] = useState<BadgeId[]>([])

  useEffect(() => {
    if (!earned) return
    ;(async () => {
      const have = new Set((await db.achievements.toArray()).map((a) => a.id))
      const fresh = earned.filter((id) => !have.has(id))
      if (!fresh.length) return
      const now = new Date().toISOString()
      await db.achievements.bulkPut(fresh.map((id) => ({ id, unlockedAt: now })))
      setQueue((q) => [...q, ...fresh])
      navigator.vibrate?.([30, 50, 30])
    })()
  }, [earned])

  // Каждый бейдж показывается ~2.6 с, по очереди.
  useEffect(() => {
    if (!queue.length) return
    const id = setTimeout(() => setQueue((q) => q.slice(1)), 2600)
    return () => clearTimeout(id)
  }, [queue])

  const cur = queue[0]
  if (!cur) return null
  const b = BADGES.find((x) => x.id === cur)!
  return (
    <div className="badge-toast" onClick={() => setQueue((q) => q.slice(1))}>
      <div className="badge-toast-inner" key={cur}>
        <div className="badge big on">{b.icon}</div>
        <div className="pink small" style={{ fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: 14 }}>{t('achievements.unlocked')}</div>
        <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{t(`achievements.items.${cur}.name`)}</div>
        <div className="muted small">{t(`achievements.items.${cur}.desc`)}</div>
      </div>
    </div>
  )
}
