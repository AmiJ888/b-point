/* ==========================================================
   Сферы жизни: колесо баланса (текущее + наложение первой, декабрьской оценки),
   список сфер с целями и прогрессом шагов, оценка колеса, редактирование сфер.
   ========================================================== */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../../db/db'
import type { Sphere } from '../../db/types'
import { useSettings } from '../../lib/store'
import { fmt, todayISO } from '../../lib/dates'
import { RadarChart } from '../../components/charts'
import { ProgressBar, Sheet } from '../../components/ui'
import { Icon } from '../../components/Icon'

export function useWheel() {
  const ratings = useLiveQuery(() => db.wheelRatings.orderBy('date').toArray(), []) ?? []
  return { first: ratings[0], last: ratings[ratings.length - 1], all: ratings }
}

/** Колесо: розовое — сейчас, голубой пунктир — первая оценка. */
export function Wheel({ spheres }: { spheres: Sphere[] }) {
  const { t } = useTranslation()
  const s = useSettings()
  const { first, last } = useWheel()
  if (!last) return <div className="muted small" style={{ textAlign: 'center', padding: 20 }}>{t('spheres.noRatings')}</div>
  const layers = [
    ...(first && first.id !== last.id ? [{ values: spheres.map((x) => first.ratings[x.id] ?? 0), color: '#3DA9FC' }] : []),
    { values: spheres.map((x) => last.ratings[x.id] ?? 0), color: '#FF2D78', fill: true },
  ]
  return (
    <div>
      <RadarChart axes={spheres.map((x) => ({ label: x.emoji }))} layers={layers} />
      <div className="row small" style={{ justifyContent: 'center', gap: 16, marginTop: 4 }}>
        <span className="pink">● {t('spheres.current')}</span>
        {first && first.id !== last.id && <span className="blue">┅ {t('spheres.first')} · {fmt(first.date, s.lang, 'd MMM')}</span>}
      </div>
    </div>
  )
}

export function Spheres() {
  const { t } = useTranslation()
  const s = useSettings()
  const nav = useNavigate()
  const spheres = useLiveQuery(() => db.spheres.orderBy('order').toArray(), []) ?? []
  const milestones = useLiveQuery(() => db.milestones.toArray(), []) ?? []
  const { last } = useWheel()
  const [rateOpen, setRateOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)

  return (
    <div>
      <div className="card">
        <div className="spread" style={{ marginBottom: 6 }}>
          <span style={{ fontWeight: 700 }}>{t('spheres.wheel')}</span>
          {last && <span className="dim small">{t('spheres.lastRated', { date: fmt(last.date, s.lang, 'd MMM') })}</span>}
        </div>
        <Wheel spheres={spheres} />
        <button className="btn primary block" style={{ marginTop: 12 }} onClick={() => setRateOpen(true)}>{t('spheres.rate')}</button>
      </div>

      <div className="spread">
        <div className="section-title">{t('goals.spheres')}</div>
        <button className="btn ghost small" onClick={() => setEditOpen(true)}>{t('spheres.edit')}</button>
      </div>
      <div className="stack">
        {spheres.map((sp) => {
          const ms = milestones.filter((m) => m.sphereId === sp.id)
          const done = ms.filter((m) => m.done).length
          return (
            <button key={sp.id} className="card" style={{ textAlign: 'left', width: '100%', borderLeft: `4px solid ${sp.color}` }} onClick={() => nav(`/sphere/${sp.id}`)}>
              <div className="spread">
                <span style={{ fontWeight: 700 }}>{sp.emoji} {sp.name}</span>
                <span className="row" style={{ gap: 6 }}>
                  {last?.ratings[sp.id] !== undefined && <b style={{ color: sp.color }}>{last.ratings[sp.id]}/10</b>}
                  <Icon name="chevron" size={18} className="chev" />
                </span>
              </div>
              {sp.goal ? <div className="muted small" style={{ marginTop: 4 }}>🎯 {sp.goal}</div> : null}
              {ms.length > 0 && (
                <div style={{ marginTop: 8 }}>
                  <div className="dim small" style={{ marginBottom: 4 }}>{t('spheres.progress', { done, total: ms.length })}</div>
                  <ProgressBar value={done / ms.length} />
                </div>
              )}
            </button>
          )
        })}
      </div>
      <RateSheet open={rateOpen} spheres={spheres} onClose={() => setRateOpen(false)} />
      <EditSpheresSheet open={editOpen} spheres={spheres} onClose={() => setEditOpen(false)} />
    </div>
  )
}

/** Оценка колеса (1–10 по каждой сфере). Предзаполняется последней оценкой. */
export function RateSheet({ open, spheres, onClose, onSaved }: { open: boolean; spheres: Sphere[]; onClose: () => void; onSaved?: () => void }) {
  const { t } = useTranslation()
  const { last } = useWheel()
  const [r, setR] = useState<Record<string, number>>({})
  useEffect(() => { if (open) setR(last?.ratings ?? {}) }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  async function save() {
    const today = todayISO()
    const ratings = Object.fromEntries(spheres.map((x) => [x.id, r[x.id] ?? 5]))
    // одна оценка в день: повторная перезаписывает сегодняшнюю
    const existing = await db.wheelRatings.where('date').equals(today).first()
    if (existing) await db.wheelRatings.update(existing.id, { ratings })
    else await db.wheelRatings.add({ id: uid(), date: today, ratings })
    onSaved?.()
    onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} title={t('spheres.rateTitle')}>
      <div className="stack" style={{ gap: 16 }}>
        {spheres.map((x) => (
          <div key={x.id}>
            <div className="spread" style={{ marginBottom: 4 }}><span>{x.emoji} {x.name}</span><b style={{ color: x.color, fontSize: 18 }}>{r[x.id] ?? 5}</b></div>
            <input type="range" min={1} max={10} value={r[x.id] ?? 5} onChange={(e) => setR({ ...r, [x.id]: +e.target.value })} />
          </div>
        ))}
        <button className="btn primary block" onClick={save}>{t('common.save')}</button>
      </div>
    </Sheet>
  )
}

const COLORS = ['#FF2D78', '#3DA9FC', '#B46CFF', '#FF9F43', '#3DDC97', '#7CE38B', '#6C7BFF', '#FF7EB6', '#FFD43B']

/** Редактирование списка сфер: название, эмодзи, цвет, порядок, добавить/удалить. */
function EditSpheresSheet({ open, spheres, onClose }: { open: boolean; spheres: Sphere[]; onClose: () => void }) {
  const { t } = useTranslation()
  const up = (id: string, p: Partial<Sphere>) => db.spheres.update(id, p)
  async function move(i: number, d: -1 | 1) {
    const a = spheres[i]; const b = spheres[i + d]
    if (!a || !b) return
    await db.transaction('rw', db.spheres, async () => { await up(a.id, { order: b.order }); await up(b.id, { order: a.order }) })
  }
  async function remove(sp: Sphere) {
    if (!confirm(t('spheres.deleteConfirm'))) return
    await db.transaction('rw', db.spheres, db.milestones, async () => {
      await db.milestones.where('sphereId').equals(sp.id).delete()
      await db.spheres.delete(sp.id)
    })
  }
  return (
    <Sheet open={open} onClose={onClose} title={t('spheres.editTitle')}>
      <div className="stack">
        {spheres.map((sp, i) => (
          <div key={sp.id} className="card tight stack" style={{ gap: 8 }}>
            <div className="row">
              <input defaultValue={sp.emoji} onBlur={(e) => up(sp.id, { emoji: e.target.value || '•' })} style={{ width: 56, textAlign: 'center', fontSize: 20 }} />
              <input defaultValue={sp.name} onBlur={(e) => e.target.value.trim() && up(sp.id, { name: e.target.value.trim() })} />
            </div>
            <div className="row" style={{ gap: 6 }}>
              {COLORS.map((c) => (
                <button key={c} onClick={() => up(sp.id, { color: c })} aria-label={c}
                  style={{ width: 26, height: 26, borderRadius: 13, background: c, boxShadow: sp.color === c ? `0 0 0 2px var(--card), 0 0 0 4px ${c}` : undefined }} />
              ))}
              <span className="grow" />
              <button className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="up">↑</button>
              <button className="icon-btn" disabled={i === spheres.length - 1} onClick={() => move(i, 1)} aria-label="down">↓</button>
              <button className="icon-btn dim" onClick={() => remove(sp)} aria-label={t('common.delete')}><Icon name="trash" size={18} /></button>
            </div>
          </div>
        ))}
        <button className="btn block" onClick={() => db.spheres.add({ id: uid(), name: t('spheres.add'), emoji: '✨', color: COLORS[spheres.length % COLORS.length], order: Date.now() })}>
          <Icon name="plus" size={20} /> {t('spheres.add')}
        </button>
        <button className="btn primary block" onClick={onClose}>{t('common.done')}</button>
      </div>
    </Sheet>
  )
}
