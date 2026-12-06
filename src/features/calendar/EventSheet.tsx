/* Добавить / изменить запись календаря: событие, дедлайн, цель, этап программы, заметка.
   Можно задать время, сферу, период (до даты) и повтор. */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../../db/db'
import type { CalendarEvent, EventKind, RepeatType } from '../../db/types'
import { Sheet } from '../../components/ui'

const KINDS: EventKind[] = ['event', 'deadline', 'goal', 'milestone', 'note']
const REPEATS: RepeatType[] = ['none', 'daily', 'weekdays', 'days', 'weekly']
const WEEK = [1, 2, 3, 4, 5, 6, 0]

export function EventSheet({ open, event, date, onClose }: { open: boolean; event?: CalendarEvent; date: string; onClose: () => void }) {
  const { t } = useTranslation()
  const spheres = useLiveQuery(() => db.spheres.orderBy('order').toArray(), []) ?? []
  const wd = t('weekdaysShort', { returnObjects: true }) as string[]
  const [f, setF] = useState<Partial<CalendarEvent>>({})
  useEffect(() => {
    if (open) setF(event ?? { kind: 'event', date, repeat: 'none', repeatDays: [] })
  }, [open, event, date])
  const set = (p: Partial<CalendarEvent>) => setF((x) => ({ ...x, ...p }))

  async function save() {
    if (!f.title?.trim() || !f.date) return
    const data: Omit<CalendarEvent, 'id'> = {
      title: f.title.trim(), kind: f.kind ?? 'event', date: f.date, endDate: f.endDate || undefined,
      time: f.time || undefined, sphereId: f.sphereId, repeat: f.repeat ?? 'none',
      repeatDays: f.repeat === 'days' ? f.repeatDays ?? [] : undefined, note: f.note?.trim() || undefined,
    }
    if (event) await db.events.update(event.id, data)
    else await db.events.add({ id: uid(), ...data })
    onClose()
  }
  async function remove() {
    if (event && confirm(t('calendar.deleteConfirm'))) { await db.events.delete(event.id); onClose() }
  }

  const days = f.repeatDays ?? []
  return (
    <Sheet open={open} onClose={onClose} title={event ? t('common.edit') : t('calendar.addEvent')}>
      <div className="stack">
        <div className="chips">
          {KINDS.map((k) => <button key={k} className={'chip' + (f.kind === k ? ' active' : '')} onClick={() => set({ kind: k })}>{t(`calendar.kinds.${k}`)}</button>)}
        </div>
        <div className="field"><label>{t('calendar.title')}</label><input value={f.title ?? ''} onChange={(e) => set({ title: e.target.value })} autoFocus={!event} /></div>
        <div className="row">
          <div className="field grow"><label>{t('calendar.date')}</label><input type="date" value={f.date ?? ''} onChange={(e) => set({ date: e.target.value })} /></div>
          <div className="field" style={{ width: 120 }}><label>{t('calendar.time')}</label><input type="time" value={f.time ?? ''} onChange={(e) => set({ time: e.target.value })} /></div>
        </div>

        <div className="field">
          <label>{t('calendar.repeat')}</label>
          <div className="chips">
            {REPEATS.map((r) => <button key={r} className={'chip' + (f.repeat === r ? ' active' : '')} onClick={() => set({ repeat: r })}>{t(`calendar.repeats.${r}`)}</button>)}
          </div>
          {f.repeat === 'days' && (
            <div className="row" style={{ gap: 6, marginTop: 6 }}>
              {WEEK.map((d) => (
                <button key={d} className={'chip grow' + (days.includes(d) ? ' active' : '')} style={{ justifyContent: 'center', padding: 0, minHeight: 44 }}
                  onClick={() => set({ repeatDays: days.includes(d) ? days.filter((x) => x !== d) : [...days, d] })}>{wd[d]}</button>
              ))}
            </div>
          )}
        </div>
        <div className="field">
          <label>{f.repeat === 'none' ? t('calendar.endDate') : t('calendar.repeatUntil')} ({t('common.optional')})</label>
          <input type="date" value={f.endDate ?? ''} min={f.date} onChange={(e) => set({ endDate: e.target.value })} />
        </div>

        <div className="field">
          <label>{t('calendar.sphere')}</label>
          <div className="chips">
            <button className={'chip' + (!f.sphereId ? ' active' : '')} onClick={() => set({ sphereId: undefined })}>{t('habits.noSphere')}</button>
            {spheres.map((s) => (
              <button key={s.id} className={'chip' + (f.sphereId === s.id ? ' active' : '')} onClick={() => set({ sphereId: s.id })}>
                <i className="dot" style={{ background: s.color }} /> {s.name}
              </button>
            ))}
          </div>
        </div>
        <div className="field"><label>{t('calendar.note')}</label><textarea value={f.note ?? ''} onChange={(e) => set({ note: e.target.value })} style={{ minHeight: 60 }} /></div>
        <button className="btn primary block" disabled={!f.title?.trim() || !f.date} onClick={save}>{t('common.save')}</button>
        {event && <button className="btn danger block" onClick={remove}>{t('common.delete')}</button>}
      </div>
    </Sheet>
  )
}
