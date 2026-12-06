/* Шторка создания / редактирования привычки. */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../../db/db'
import type { Habit } from '../../db/types'
import { Sheet } from '../../components/ui'
import { todayISO } from '../../lib/dates'

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] // Пн…Вс

export function HabitSheet({ open, habit, onClose }: { open: boolean; habit?: Habit; onClose: () => void }) {
  const { t } = useTranslation()
  const spheres = useLiveQuery(() => db.spheres.orderBy('order').toArray(), []) ?? []
  const wd = t('weekdaysShort', { returnObjects: true }) as string[]
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('✨')
  const [sphereId, setSphereId] = useState<string | undefined>()
  const [days, setDays] = useState<number[]>([])

  // При открытии — заполняем поля из выбранной привычки.
  useEffect(() => {
    if (!open) return
    setName(habit?.name ?? '')
    setEmoji(habit?.emoji ?? '✨')
    setSphereId(habit?.sphereId)
    setDays(habit?.days ?? [])
  }, [open, habit])

  const toggleDay = (d: number) => setDays((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]))

  async function save() {
    if (!name.trim()) return
    const data = { name: name.trim(), emoji: emoji.trim() || '✨', sphereId, days: days.length === 7 ? [] : days }
    if (habit) await db.habits.update(habit.id, data)
    else await db.habits.add({ id: uid(), ...data, order: Date.now(), createdAt: todayISO() })
    onClose()
  }

  async function remove() {
    if (!habit || !confirm(t('habits.deleteConfirm'))) return
    await db.transaction('rw', db.habits, db.habitLogs, async () => {
      await db.habitLogs.where('habitId').equals(habit.id).delete()
      await db.habits.delete(habit.id)
    })
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={habit ? t('habits.edit') : t('habits.add')}>
      <div className="stack">
        <div className="row">
          <div className="field" style={{ width: 76 }}>
            <label>{t('habits.emoji')}</label>
            <input value={emoji} onChange={(e) => setEmoji(e.target.value)} style={{ textAlign: 'center', fontSize: 22 }} />
          </div>
          <div className="field grow">
            <label>{t('habits.name')}</label>
            <input value={name} onChange={(e) => setName(e.target.value)} autoFocus={!habit} />
          </div>
        </div>

        <div className="field">
          <label>{t('habits.sphere')}</label>
          <div className="chips">
            <button className={'chip' + (!sphereId ? ' active' : '')} onClick={() => setSphereId(undefined)}>{t('habits.noSphere')}</button>
            {spheres.map((s) => (
              <button key={s.id} className={'chip' + (sphereId === s.id ? ' active' : '')} onClick={() => setSphereId(s.id)}>
                {s.emoji} {s.name}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label>{t('habits.days')}: {days.length === 0 || days.length === 7 ? t('habits.everyDay') : t('habits.selectedDays')}</label>
          <div className="row" style={{ gap: 6 }}>
            {WEEK_ORDER.map((d) => (
              <button key={d} className={'chip grow' + (days.length === 0 || days.includes(d) ? ' active' : '')}
                style={{ justifyContent: 'center', padding: 0, minHeight: 44 }}
                onClick={() => (days.length === 0 ? setDays(WEEK_ORDER.filter((x) => x !== d)) : toggleDay(d))}>
                {wd[d]}
              </button>
            ))}
          </div>
        </div>

        <button className="btn primary block" onClick={save} disabled={!name.trim()}>{t('common.save')}</button>
        {habit && <button className="btn danger block" onClick={remove}>{t('common.delete')}</button>}
      </div>
    </Sheet>
  )
}
