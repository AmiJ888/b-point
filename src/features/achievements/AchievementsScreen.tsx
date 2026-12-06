/* Сетка бейджей: полученные светятся неоном, остальные — приглушены. */
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { useSettings } from '../../lib/store'
import { fmt } from '../../lib/dates'
import { Header, ProgressBar } from '../../components/ui'
import { BADGES } from './achievements'

export function AchievementsScreen() {
  const { t } = useTranslation()
  const s = useSettings()
  const got = useLiveQuery(() => db.achievements.toArray(), []) ?? []
  const map = new Map(got.map((a) => [a.id, a.unlockedAt]))
  return (
    <div className="screen">
      <Header title={t('achievements.title')} back />
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="spread small" style={{ marginBottom: 8 }}>
          <span className="muted">{t('achievements.progress', { done: map.size, total: BADGES.length })}</span>
        </div>
        <ProgressBar value={map.size / BADGES.length} />
      </div>
      <div className="badge-grid">
        {BADGES.map((b) => {
          const at = map.get(b.id)
          return (
            <div key={b.id} className={'badge-cell' + (at ? ' on' : '')}>
              <div className={'badge' + (at ? ' on' : '')}>{at ? b.icon : '🔒'}</div>
              <div className="name">{t(`achievements.items.${b.id}.name`)}</div>
              <div className="desc">{at ? fmt(at.slice(0, 10), s.lang, 'd MMM') : t(`achievements.items.${b.id}.desc`)}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
