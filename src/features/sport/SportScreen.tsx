/* «Спорт» (вкладка Трекинга): Тренировки · Тело · Фото. */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Segmented } from '../../components/ui'
import { Workouts } from './Workouts'
import { Body } from './Body'
import { Photos } from './Photos'

type Tab = 'workouts' | 'body' | 'photos'

export function SportScreen() {
  const { t } = useTranslation()
  const [tab, setTab] = useState<Tab>('workouts')
  return (
    <div>
      <Segmented<Tab> value={tab} onChange={setTab} options={(['workouts', 'body', 'photos'] as Tab[]).map((v) => ({ value: v, label: t(`sport.${v}`) }))} />
      <div style={{ marginTop: 16 }}>
        {tab === 'workouts' && <Workouts />}
        {tab === 'body' && <Body />}
        {tab === 'photos' && <Photos />}
      </div>
    </div>
  )
}
