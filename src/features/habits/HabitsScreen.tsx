/* Подвкладка «Привычки»: все привычки, стрики, тепловая карта. */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Habit } from '../../db/types'
import { todayISO } from '../../lib/dates'
import { isScheduled } from '../../lib/habits'
import { Icon } from '../../components/Icon'
import { HabitList } from './HabitList'
import { HabitSheet } from './HabitSheet'
import { Heatmap } from './Heatmap'
import { useHabits } from './useHabits'

export function HabitsScreen() {
  const { t } = useTranslation()
  const { habits, done } = useHabits()
  const [editing, setEditing] = useState<Habit | undefined>()
  const [open, setOpen] = useState(false)
  const today = todayISO()
  const todays = habits.filter((h) => isScheduled(h, today))
  const others = habits.filter((h) => !isScheduled(h, today))

  const edit = (h?: Habit) => { setEditing(h); setOpen(true) }

  return (
    <div>
      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>{t('habits.heatmap')}</div>
        <Heatmap habits={habits} done={done} />
      </div>

      <div className="spread">
        <div className="section-title">{t('habits.today')}</div>
        <button className="btn ghost" onClick={() => edit()}><Icon name="plus" size={20} /> {t('common.add')}</button>
      </div>
      {habits.length === 0 ? (
        <div className="card empty">{t('habits.empty')}</div>
      ) : (
        <>
          {todays.length > 0 && <HabitList habits={todays} done={done} date={today} onEdit={edit} showBest />}
          {others.length > 0 && (
            <div style={{ marginTop: 12, opacity: 0.6 }}>
              <HabitList habits={others} done={done} date={today} onEdit={edit} showBest />
            </div>
          )}
        </>
      )}
      <HabitSheet open={open} habit={editing} onClose={() => setOpen(false)} />
    </div>
  )
}
