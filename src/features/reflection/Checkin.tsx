/* Вечерний чек-ин (30 секунд): настроение, энергия, сон, победа дня, мысль.
   Плюс быстрый перенос невыполненных задач на завтра. */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import type { Checkin as CheckinT } from '../../db/types'
import { useSettings } from '../../lib/store'
import { fmt, todayISO } from '../../lib/dates'
import { num } from '../../lib/units'
import { moveUndoneToTomorrow } from '../calendar/DayScreen'

export function CheckinForm({ onSaved }: { onSaved?: () => void }) {
  const { t } = useTranslation()
  const today = todayISO()
  const moods = t('journal.moods', { returnObjects: true }) as string[]
  const existing = useLiveQuery(() => db.checkins.get(today), [today])
  const undone = useLiveQuery(() => db.tasks.where('date').equals(today).filter((x) => !x.done).count(), [today]) ?? 0
  const [f, setF] = useState<Partial<CheckinT>>({})
  const [saved, setSaved] = useState(false)
  const [moved, setMoved] = useState<number | null>(null)
  useEffect(() => { if (existing) setF(existing) }, [existing?.date]) // eslint-disable-line react-hooks/exhaustive-deps

  async function save() {
    if (!f.mood || !f.energy) return
    await db.checkins.put({ date: today, mood: f.mood, energy: f.energy, sleep: f.sleep, win: f.win?.trim() || undefined, thought: f.thought?.trim() || undefined })
    setSaved(true)
    onSaved?.()
  }

  return (
    <div className="stack">
      <div className="field">
        <label>{t('reflection.mood')}</label>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          {moods.map((m, i) => (
            <button key={i} className={'mood' + (f.mood === i + 1 ? ' on' : '')} style={{ width: 54, height: 54, fontSize: 30 }} onClick={() => setF({ ...f, mood: i + 1 })}>{m}</button>
          ))}
        </div>
      </div>
      <div className="field">
        <label>{t('reflection.energy')}</label>
        <div className="row" style={{ gap: 6 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} className={'chip grow' + (f.energy && n <= f.energy ? ' active' : '')} style={{ justifyContent: 'center', minHeight: 44 }} onClick={() => setF({ ...f, energy: n })}>⚡{n}</button>
          ))}
        </div>
      </div>
      <div className="field"><label>{t('reflection.sleep')}</label>
        <input inputMode="decimal" value={f.sleep ?? ''} onChange={(e) => setF({ ...f, sleep: num(e.target.value) })} style={{ width: 120 }} /></div>
      <div className="field"><label>🏆 {t('reflection.win')}</label>
        <input value={f.win ?? ''} placeholder={t('reflection.winPh')} onChange={(e) => setF({ ...f, win: e.target.value })} /></div>
      <div className="field"><label>💭 {t('reflection.thought')}</label>
        <textarea value={f.thought ?? ''} placeholder={t('reflection.thoughtPh')} onChange={(e) => setF({ ...f, thought: e.target.value })} style={{ minHeight: 60 }} /></div>

      {undone > 0 && moved === null && (
        <div className="card tight spread">
          <span className="small muted">{t('reflection.undoneTasks', { count: undone })}</span>
          <button className="btn ghost small" onClick={async () => setMoved(await moveUndoneToTomorrow(today))}>→ {t('common.tomorrow')}</button>
        </div>
      )}
      {moved !== null && <div className="muted small">{t('plan.moved', { count: moved })}</div>}

      <button className="btn primary block" disabled={!f.mood || !f.energy} onClick={save}>{t('common.save')}</button>
      {saved && <div className="neon-text" style={{ textAlign: 'center', fontWeight: 700 }}>{t('reflection.saved')}</div>}
    </div>
  )
}

export function CheckinHistory() {
  const { t } = useTranslation()
  const s = useSettings()
  const moods = t('journal.moods', { returnObjects: true }) as string[]
  const list = useLiveQuery(() => db.checkins.orderBy('date').reverse().limit(14).toArray(), []) ?? []
  if (!list.length) return <div className="card empty">{t('reflection.noHistory')}</div>
  return (
    <div className="list">
      {list.map((c) => (
        <div key={c.date} className="list-row">
          <span style={{ fontSize: 24 }}>{moods[c.mood - 1]}</span>
          <span className="grow">
            <div className="small muted">{fmt(c.date, s.lang, 'd MMM, EEE')} · ⚡{c.energy}{c.sleep ? ` · 😴 ${c.sleep}` : ''}</div>
            {c.win && <div>🏆 {c.win}</div>}
            {c.thought && <div className="muted small">{c.thought}</div>}
          </span>
        </div>
      ))}
    </div>
  )
}
