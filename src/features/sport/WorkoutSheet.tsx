/* Шторка тренировки: тип, длительность, интенсивность, упражнения, заметка. */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../../db/db'
import type { Exercise, Workout } from '../../db/types'
import { Sheet } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { todayISO } from '../../lib/dates'
import { num } from '../../lib/units'

export function WorkoutSheet({ open, workout, onClose }: { open: boolean; workout?: Workout; onClose: () => void }) {
  const { t } = useTranslation()
  const types = useLiveQuery(() => db.workoutTypes.toArray(), []) ?? []
  const [date, setDate] = useState(todayISO())
  const [type, setType] = useState('')
  const [duration, setDuration] = useState('45')
  const [intensity, setIntensity] = useState(3)
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [note, setNote] = useState('')
  const [customType, setCustomType] = useState('')

  useEffect(() => {
    if (!open) return
    setDate(workout?.date ?? todayISO())
    setType(workout?.type ?? '')
    setDuration(String(workout?.duration ?? 45))
    setIntensity(workout?.intensity ?? 3)
    setExercises(workout?.exercises ?? [])
    setNote(workout?.note ?? '')
    setCustomType('')
  }, [open, workout])

  const typeName = type || types[0]?.name || ''
  const setEx = (i: number, p: Partial<Exercise>) => setExercises((xs) => xs.map((x, k) => (k === i ? { ...x, ...p } : x)))

  async function addType() {
    const name = customType.trim()
    if (!name) return
    if (!types.some((x) => x.name === name)) await db.workoutTypes.add({ id: uid(), name })
    setType(name)
    setCustomType('')
  }

  async function save() {
    const data = {
      date, type: typeName, duration: num(duration) ?? 0, intensity,
      exercises: exercises.filter((e) => e.name.trim()), note: note.trim() || undefined,
    }
    if (workout) await db.workouts.update(workout.id, data)
    else await db.workouts.add({ id: uid(), ...data })
    onClose()
  }

  async function remove() {
    if (workout && confirm(t('sport.deleteWorkout'))) { await db.workouts.delete(workout.id); onClose() }
  }

  return (
    <Sheet open={open} onClose={onClose} title={workout ? t('common.edit') : t('sport.addWorkout')}>
      <div className="stack">
        <div className="field">
          <label>{t('sport.type')}</label>
          <div className="chips">
            {types.map((x) => (
              <button key={x.id} className={'chip' + (typeName === x.name ? ' active' : '')} onClick={() => setType(x.name)}>{x.name}</button>
            ))}
          </div>
          <div className="row">
            <input value={customType} onChange={(e) => setCustomType(e.target.value)} placeholder={t('sport.customType')} onKeyDown={(e) => e.key === 'Enter' && addType()} />
            <button className="btn" onClick={addType} disabled={!customType.trim()} aria-label={t('common.add')}><Icon name="plus" /></button>
          </div>
        </div>
        <div className="row">
          <div className="field grow"><label>{t('finance.date')}</label><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></div>
          <div className="field" style={{ width: 130 }}><label>{t('sport.duration')}</label><input inputMode="numeric" value={duration} onChange={(e) => setDuration(e.target.value)} /></div>
        </div>
        <div className="field">
          <label>{t('sport.intensity')}: {intensity}/5</label>
          <div className="row" style={{ gap: 6 }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} className={'chip grow' + (n <= intensity ? ' active' : '')} style={{ justifyContent: 'center', minHeight: 44 }} onClick={() => setIntensity(n)}>
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label>{t('sport.exercises')} ({t('common.optional')})</label>
          {exercises.map((e, i) => (
            <div key={i} className="card tight stack" style={{ gap: 8 }}>
              <div className="row">
                <input value={e.name} onChange={(ev) => setEx(i, { name: ev.target.value })} placeholder={t('sport.exercise')} />
                <button className="icon-btn dim" onClick={() => setExercises((xs) => xs.filter((_, k) => k !== i))} aria-label={t('common.delete')}><Icon name="close" size={18} /></button>
              </div>
              <div className="row">
                <input inputMode="numeric" value={e.sets ?? ''} onChange={(ev) => setEx(i, { sets: num(ev.target.value) })} placeholder={t('sport.sets')} />
                <input inputMode="numeric" value={e.reps ?? ''} onChange={(ev) => setEx(i, { reps: num(ev.target.value) })} placeholder={t('sport.reps')} />
                <input inputMode="decimal" value={e.weight ?? ''} onChange={(ev) => setEx(i, { weight: num(ev.target.value) })} placeholder={t('sport.weight')} />
              </div>
            </div>
          ))}
          <button className="btn ghost" style={{ alignSelf: 'flex-start', paddingLeft: 4 }} onClick={() => setExercises((xs) => [...xs, { name: '' }])}>
            <Icon name="plus" size={18} /> {t('sport.addExercise')}
          </button>
        </div>

        <div className="field"><label>{t('sport.note')}</label><textarea value={note} onChange={(e) => setNote(e.target.value)} style={{ minHeight: 70 }} /></div>
        <button className="btn primary block" onClick={save} disabled={!typeName}>{t('common.save')}</button>
        {workout && <button className="btn danger block" onClick={remove}>{t('common.delete')}</button>}
      </div>
    </Sheet>
  )
}
