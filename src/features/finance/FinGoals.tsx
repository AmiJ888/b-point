/* Финансовые цели (накопления): сколько нужно, сколько уже есть, сколько откладывать в месяц. */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { differenceInCalendarMonths } from 'date-fns'
import { db, uid } from '../../db/db'
import type { FinGoal } from '../../db/types'
import { useSettings } from '../../lib/store'
import { fmt, fromISO } from '../../lib/dates'
import { money } from '../../lib/money'
import { num } from '../../lib/units'
import { ProgressBar, Sheet } from '../../components/ui'
import { Icon } from '../../components/Icon'

export function FinGoals() {
  const { t } = useTranslation()
  const s = useSettings()
  const goals = useLiveQuery(() => db.finGoals.orderBy('order').toArray(), []) ?? []
  const [edit, setEdit] = useState<FinGoal | undefined>()
  const [open, setOpen] = useState(false)
  const [moveFor, setMoveFor] = useState<{ goal: FinGoal; sign: 1 | -1 } | null>(null)
  const m = (n: number) => money(n, s.currency, s.lang)

  return (
    <div className="stack">
      {goals.length === 0 && <div className="card empty">{t('finance.goalsEmpty')}</div>}
      {goals.map((g) => {
        const done = g.saved >= g.target
        const months = g.deadline ? Math.max(1, differenceInCalendarMonths(fromISO(g.deadline), new Date())) : 0
        const perMonth = months && !done ? (g.target - g.saved) / months : 0
        return (
          <div key={g.id} className={'card' + (done ? ' neon' : '')}>
            <button className="spread" style={{ width: '100%', textAlign: 'left' }} onClick={() => { setEdit(g); setOpen(true) }}>
              <span className="row"><span style={{ fontSize: 28 }}>{g.emoji}</span>
                <span><div style={{ fontWeight: 700 }}>{g.name}</div>
                  {g.deadline && <div className="muted small">⏳ {fmt(g.deadline, s.lang, 'd MMMM yyyy')}</div>}</span>
              </span>
              <span className="pink" style={{ fontWeight: 800 }}>{Math.min(100, Math.round((g.saved / g.target) * 100))}%</span>
            </button>
            <div style={{ margin: '12px 0 6px' }}><ProgressBar value={g.saved / g.target} /></div>
            <div className="spread small">
              <span><b>{m(g.saved)}</b> <span className="muted">/ {m(g.target)}</span></span>
              {done ? <span className="neon-text" style={{ fontWeight: 700 }}>🎉 {t('finance.goalDone')}</span>
                : perMonth > 0 && <span className="blue">{t('finance.goalPerMonth', { sum: m(Math.ceil(perMonth)) })}</span>}
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn grow primary" onClick={() => setMoveFor({ goal: g, sign: 1 })}>+ {t('finance.goalAdd')}</button>
              <button className="btn" onClick={() => setMoveFor({ goal: g, sign: -1 })}>− {t('finance.goalTake')}</button>
            </div>
          </div>
        )
      })}
      <button className="btn block" onClick={() => { setEdit(undefined); setOpen(true) }}><Icon name="plus" size={20} /> {t('finance.goalNew')}</button>
      <GoalSheet open={open} goal={edit} onClose={() => setOpen(false)} />
      <AmountSheet data={moveFor} onClose={() => setMoveFor(null)} />
    </div>
  )
}

function GoalSheet({ open, goal, onClose }: { open: boolean; goal?: FinGoal; onClose: () => void }) {
  const { t } = useTranslation()
  const [f, setF] = useState({ name: '', emoji: '🎯', target: '', saved: '', deadline: '' })
  useEffect(() => {
    if (open) setF({ name: goal?.name ?? '', emoji: goal?.emoji ?? '🎯', target: goal ? String(goal.target) : '', saved: goal ? String(goal.saved) : '', deadline: goal?.deadline ?? '' })
  }, [open, goal])
  const target = num(f.target)

  async function save() {
    if (!f.name.trim() || !target) return
    const data = { name: f.name.trim(), emoji: f.emoji || '🎯', target, saved: num(f.saved) ?? 0, deadline: f.deadline || undefined }
    if (goal) await db.finGoals.update(goal.id, data)
    else await db.finGoals.add({ id: uid(), ...data, order: Date.now() })
    onClose()
  }
  async function remove() {
    if (goal && confirm(t('finance.deleteGoal'))) { await db.finGoals.delete(goal.id); onClose() }
  }

  return (
    <Sheet open={open} onClose={onClose} title={goal ? t('common.edit') : t('finance.goalNew')}>
      <div className="stack">
        <div className="row">
          <input value={f.emoji} onChange={(e) => setF({ ...f, emoji: e.target.value })} style={{ width: 64, textAlign: 'center', fontSize: 22 }} />
          <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={t('finance.goalName')} autoFocus={!goal} />
        </div>
        <div className="row">
          <div className="field grow"><label>{t('finance.goalTarget')}</label><input inputMode="decimal" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })} /></div>
          <div className="field grow"><label>{t('finance.goalSaved')}</label><input inputMode="decimal" value={f.saved} onChange={(e) => setF({ ...f, saved: e.target.value })} /></div>
        </div>
        <div className="field"><label>{t('finance.goalDeadline')} ({t('common.optional')})</label><input type="date" value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} /></div>
        <button className="btn primary block" disabled={!f.name.trim() || !target} onClick={save}>{t('common.save')}</button>
        {goal && <button className="btn danger block" onClick={remove}>{t('common.delete')}</button>}
      </div>
    </Sheet>
  )
}

/** Отложить / взять сумму из цели. */
function AmountSheet({ data, onClose }: { data: { goal: FinGoal; sign: 1 | -1 } | null; onClose: () => void }) {
  const { t } = useTranslation()
  const s = useSettings()
  const [v, setV] = useState('')
  useEffect(() => setV(''), [data])
  if (!data) return null
  const { goal, sign } = data
  async function save() {
    const n = num(v)
    if (!n) return
    const saved = Math.max(0, goal.saved + sign * n)
    await db.finGoals.update(goal.id, { saved, doneAt: saved >= goal.target ? new Date().toISOString() : undefined })
    onClose()
  }
  return (
    <Sheet open onClose={onClose} title={`${goal.emoji} ${goal.name}`}>
      <div className="stack">
        <div className="amount-input">
          <span>{sign > 0 ? '+' : '−'}</span>
          <input inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} placeholder="0" autoFocus />
          <span>{s.currency}</span>
        </div>
        <button className="btn primary block" disabled={!num(v)} onClick={save}>{sign > 0 ? t('finance.goalAdd') : t('finance.goalTake')}</button>
      </div>
    </Sheet>
  )
}
