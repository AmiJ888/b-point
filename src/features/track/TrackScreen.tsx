/* «Трекинг» — подвкладки Спорт / Экзамены / Проекты / Привычки / Финансы. */
import { useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Header } from '../../components/ui'
import { HabitsScreen } from '../habits/HabitsScreen'
import { FinanceScreen } from '../finance/FinanceScreen'
import { SportScreen } from '../sport/SportScreen'
import { ExamsScreen } from '../exams/ExamsScreen'
import { ProjectsScreen } from '../projects/ProjectsScreen'

export type TrackTab = 'sport' | 'exams' | 'projects' | 'habits' | 'finance'
const TABS: TrackTab[] = ['sport', 'exams', 'projects', 'habits', 'finance']

export function TrackScreen() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const { tab = 'sport' } = useParams()
  const current = (TABS.includes(tab as TrackTab) ? tab : 'sport') as TrackTab
  const activeRef = useRef<HTMLButtonElement>(null)
  // Активная подвкладка всегда видна в ленте.
  useEffect(() => { activeRef.current?.scrollIntoView({ inline: 'center', block: 'nearest' }) }, [current])

  return (
    <div className="screen">
      <Header title={t('tabs.track')} />
      <div className="tabs-scroll" role="tablist">
        {TABS.map((v) => (
          <button key={v} ref={v === current ? activeRef : undefined} role="tab" aria-selected={v === current} className={'chip' + (v === current ? ' active' : '')}
            onClick={() => nav(`/track/${v}`, { replace: true })}>
            {t(`track.${v}`)}
          </button>
        ))}
      </div>
      <div style={{ marginTop: 16 }}>
        {current === 'sport' && <SportScreen />}
        {current === 'habits' && <HabitsScreen />}
        {current === 'finance' && <FinanceScreen />}
        {current === 'exams' && <ExamsScreen />}
        {current === 'projects' && <ProjectsScreen />}
      </div>
    </div>
  )
}
