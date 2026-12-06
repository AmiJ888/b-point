/* «Ещё» — Рефлексия, Статистика, Достижения, Настройки, Фиксация версии. */
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Header, ComingSoon } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { useSettings } from '../../lib/store'
import { isFinaleOpen } from '../../lib/challenge'
import { fmt } from '../../lib/dates'

export function MoreScreen() {
  const { t } = useTranslation()
  const s = useSettings()
  const open = isFinaleOpen(s)
  const items = [
    { to: '/journal', icon: 'book', label: t('more.journal') },
    { to: '/more/reflection', icon: 'heart', label: t('more.reflection') },
    { to: '/more/stats', icon: 'chart', label: t('more.stats') },
    { to: '/more/achievements', icon: 'trophy', label: t('more.achievements') },
    { to: '/more/settings', icon: 'gear', label: t('more.settings') },
  ]
  return (
    <div className="screen">
      <Header title={t('tabs.more')} />
      <div className="list">
        {items.map((i) => (
          <Link key={i.to} to={i.to} className="list-row">
            <span className="pink"><Icon name={i.icon} /></span>
            <span className="grow">{i.label}</span>
            <Icon name="chevron" size={18} className="chev" />
          </Link>
        ))}
      </div>

      <div className="section-title" />
      <Link to="/finale" className={'list-row card' + (open ? ' neon' : '')} style={{ padding: '12px 16px' }}>
        <span className={open ? 'pink' : 'dim'}><Icon name={open ? 'flame' : 'lock'} /></span>
        <span className="grow">
          <div>{t('more.finale')}</div>
          {!open && <div className="muted small">🔒 {t('more.finaleLocked', { date: fmt(s.challengeEnd, s.lang) })}</div>}
        </span>
        <Icon name="chevron" size={18} className="chev" />
      </Link>
    </div>
  )
}

/** Заглушки разделов «Ещё» до соответствующих этапов. */
export function PlaceholderScreen({ titleKey }: { titleKey: 'more.reflection' | 'more.stats' | 'more.achievements' | 'more.finale' }) {
  const { t } = useTranslation()
  return (
    <div className="screen">
      <Header title={t(titleKey)} back />
      <ComingSoon />
    </div>
  )
}
