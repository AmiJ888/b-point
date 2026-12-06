import { useTranslation } from 'react-i18next'
import { Header, ComingSoon } from '../../components/ui'

export function GoalsScreen() {
  const { t } = useTranslation()
  return (
    <div className="screen">
      <Header title={t('tabs.goals')} />
      <ComingSoon />
    </div>
  )
}
