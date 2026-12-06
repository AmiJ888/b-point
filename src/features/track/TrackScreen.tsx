/* «Трекинг» — подвкладки Спорт / Экзамены / Проекты / Привычки. */
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Header, Segmented, ComingSoon } from '../../components/ui'
import { HabitsScreen } from '../habits/HabitsScreen'

export type TrackTab = 'sport' | 'exams' | 'projects' | 'habits'
const TABS: TrackTab[] = ['sport', 'exams', 'projects', 'habits']

export function TrackScreen() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const { tab = 'sport' } = useParams()
  const current = (TABS.includes(tab as TrackTab) ? tab : 'sport') as TrackTab

  return (
    <div className="screen">
      <Header title={t('tabs.track')} />
      <Segmented value={current} onChange={(v) => nav(`/track/${v}`, { replace: true })}
        options={TABS.map((v) => ({ value: v, label: t(`track.${v}`) }))} />
      <div style={{ marginTop: 16 }}>
        {current === 'habits' ? <HabitsScreen /> : <ComingSoon />}
      </div>
    </div>
  )
}
