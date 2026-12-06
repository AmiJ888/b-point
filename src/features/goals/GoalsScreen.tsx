/* «Цели»: Точка Б · Визуал-борд · Сферы. */
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Header, Segmented, ComingSoon } from '../../components/ui'
import { VisionBoard } from '../vision/VisionBoard'

type GoalsTab = 'pointB' | 'board' | 'spheres'
const TABS: GoalsTab[] = ['pointB', 'board', 'spheres']

export function GoalsScreen() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const { tab = 'board' } = useParams()
  const current = (TABS.includes(tab as GoalsTab) ? tab : 'board') as GoalsTab

  return (
    <div className="screen">
      <Header title={t('tabs.goals')} />
      <Segmented value={current} onChange={(v) => nav(`/goals/${v}`, { replace: true })}
        options={TABS.map((v) => ({ value: v, label: t(`goals.${v}`) }))} />
      <div style={{ marginTop: 16 }}>
        {current === 'board' ? <VisionBoard /> : <ComingSoon />}
      </div>
    </div>
  )
}
