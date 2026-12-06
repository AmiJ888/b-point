/* Нижний таб-бар на 5 вкладок. */
import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from './Icon'

const TABS = [
  { to: '/today', key: 'today' },
  { to: '/track', key: 'track' },
  { to: '/calendar', key: 'calendar' },
  { to: '/goals', key: 'goals' },
  { to: '/more', key: 'more' },
] as const

export function TabBar() {
  const { t } = useTranslation()
  return (
    <nav className="tabbar">
      {TABS.map((tab) => (
        <NavLink key={tab.key} to={tab.to} className={({ isActive }) => (isActive ? 'active' : '')}>
          <Icon name={tab.key} size={25} />
          {t(`tabs.${tab.key}`)}
        </NavLink>
      ))}
    </nav>
  )
}
