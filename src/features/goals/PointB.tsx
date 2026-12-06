/* Точка Б / Версия 2.0: общий манифест + «какая я 28 февраля» по каждой сфере. */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, kvGet, kvSet } from '../../db/db'
import { useSettings } from '../../lib/store'
import { fmt } from '../../lib/dates'

export function PointB() {
  const { t } = useTranslation()
  const s = useSettings()
  const spheres = useLiveQuery(() => db.spheres.orderBy('order').toArray(), []) ?? []
  const [manifesto, setManifesto] = useState<string | null>(null)
  useEffect(() => { kvGet('manifesto', '').then(setManifesto) }, [])

  return (
    <div>
      <div className="card neon">
        <div className="neon-text" style={{ fontWeight: 800, fontSize: 20 }}>{t('pointB.title')}</div>
        <div className="blue small" style={{ marginBottom: 12 }}>{t('pointB.subtitle', { date: fmt(s.challengeEnd, s.lang, 'd MMMM') })}</div>
        <div className="field">
          <label>{t('pointB.manifesto')}</label>
          {manifesto !== null && (
            <textarea value={manifesto} placeholder={t('pointB.manifestoPh')} style={{ minHeight: 140, fontSize: 17 }}
              onChange={(e) => { setManifesto(e.target.value); kvSet('manifesto', e.target.value) }} />
          )}
        </div>
      </div>
      <div className="section-title">{t('pointB.bySphere')}</div>
      <div className="stack">
        {spheres.map((sp) => (
          <div key={sp.id} className="card" style={{ borderLeft: `4px solid ${sp.color}` }}>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>{sp.emoji} {sp.name}</div>
            <SphereVision id={sp.id} value={sp.vision ?? ''} />
          </div>
        ))}
      </div>
    </div>
  )
}

/** Поле с локальным состоянием, чтобы курсор не прыгал при сохранении. */
function SphereVision({ id, value }: { id: string; value: string }) {
  const { t } = useTranslation()
  const [v, setV] = useState(value)
  return <textarea value={v} placeholder={t('pointB.spherePh')} style={{ minHeight: 70 }}
    onChange={(e) => { setV(e.target.value); db.spheres.update(id, { vision: e.target.value }) }} />
}
