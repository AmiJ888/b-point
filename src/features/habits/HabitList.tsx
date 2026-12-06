/* Список привычек с чекбоксами и стриками (используется на «Сегодня» и в «Привычках»). */
import { useTranslation } from 'react-i18next'
import type { Habit, ISODate } from '../../db/types'
import { Icon } from '../../components/Icon'
import { bestStreak, currentStreak, logId } from '../../lib/habits'
import { toggleHabit } from './useHabits'

export function HabitList({ habits, done, date, onEdit, showBest }: {
  habits: Habit[]
  done: Set<string>
  date: ISODate
  onEdit?: (h: Habit) => void
  showBest?: boolean
}) {
  const { t } = useTranslation()
  return (
    <div className="list">
      {habits.map((h) => {
        const on = done.has(logId(h.id, date))
        const streak = currentStreak(h, done, date)
        return (
          <div key={h.id} className={'check-row' + (on ? ' done' : '')}>
            <button className="icon-btn" onClick={() => toggleHabit(h.id, date)} aria-pressed={on} style={{ margin: -7 }}>
              <span className={'check' + (on ? ' on' : '')}><Icon name="check" size={18} stroke={2.6} /></span>
            </button>
            <button className="label row" onClick={() => (onEdit ? onEdit(h) : toggleHabit(h.id, date))} style={{ textAlign: 'left', minHeight: 44 }}>
              <span style={{ fontSize: 22 }}>{h.emoji}</span>
              <span className="grow" style={{ fontSize: 16 }}>{h.name}</span>
            </button>
            <span className={'streak' + (streak ? '' : ' cold')}>
              🔥 {streak}
              {showBest && <span className="dim" style={{ fontWeight: 500 }}> · {t('habits.best')} {bestStreak(h, done, date)}</span>}
            </span>
          </div>
        )
      })}
    </div>
  )
}
