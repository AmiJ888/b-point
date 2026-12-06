/* ==========================================================
   Тело: вес (график по неделям) и замеры раз в 2 недели.
   Тон — поддерживающий: изменения показываем нейтральным цветом,
   без оценок «хорошо / плохо».
   ========================================================== */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../../db/db'
import type { Measurement } from '../../db/types'
import { updateSettings, useSettings } from '../../lib/store'
import { addDaysISO, fmt, todayISO, weekStartISO } from '../../lib/dates'
import { num, parseLength, showLength, showWeight } from '../../lib/units'
import { LineChart } from '../../components/charts'
import { Sheet } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { WeightSheet } from './WeightSheet'

export function Body() {
  const { t } = useTranslation()
  const s = useSettings()
  const weights = useLiveQuery(() => db.weights.orderBy('date').toArray(), []) ?? []
  const measures = useLiveQuery(() => db.measurements.orderBy('date').toArray(), []) ?? []
  const [wOpen, setWOpen] = useState(false)
  const [wDate, setWDate] = useState<string | undefined>()
  const [mOpen, setMOpen] = useState(false)
  const [mEdit, setMEdit] = useState<Measurement | undefined>()
  const [field, setField] = useState<string>('')
  const [fieldsOpen, setFieldsOpen] = useState(false)
  const unitW = t(`units.${s.weightUnit}`)
  const unitL = t(`units.${s.lengthUnit}`)

  // Вес по неделям: последнее взвешивание в каждой неделе (подпись — его дата).
  const byWeek = new Map<string, { date: string; value: number }>()
  weights.forEach((w) => byWeek.set(weekStartISO(w.date), w))
  const weekKeys = [...byWeek.keys()].sort()
  const first = weights[0]
  const last = weights[weights.length - 1]
  const diff = first && last ? showWeight(last.value, s) - showWeight(first.value, s) : 0

  const fields = s.measurementFields
  const curField = fields.includes(field) ? field : fields[0]
  const lastM = measures[measures.length - 1]
  const nextM = lastM ? addDaysISO(lastM.date, 14) : todayISO()
  const due = nextM <= todayISO()

  return (
    <div>
      {/* Вес */}
      <div className="card neon">
        <div className="spread">
          <div>
            <div className="muted small">{t('sport.weightTitle')} · {t('sport.current')}</div>
            <div className="big-num" style={{ fontSize: 40, marginTop: 6 }}>
              {last ? showWeight(last.value, s) : '—'} <span className="muted" style={{ fontSize: 18 }}>{unitW}</span>
            </div>
            {first && last && first.date !== last.date && (
              <div className="blue small" style={{ marginTop: 4 }}>
                {Math.abs(diff) < 0.05 ? t('sport.noChange') : `${diff > 0 ? '+' : '−'}${Math.abs(Math.round(diff * 10) / 10)} ${unitW} ${t('sport.fromStart')}`}
              </div>
            )}
          </div>
          <button className="btn primary" onClick={() => { setWDate(undefined); setWOpen(true) }}><Icon name="plus" size={20} /></button>
        </div>
        {weekKeys.length > 1 ? (
          <div style={{ marginTop: 14 }}>
            <LineChart labels={weekKeys.map((k) => fmt(byWeek.get(k)!.date, s.lang, 'd.MM'))} series={[{ values: weekKeys.map((k) => showWeight(byWeek.get(k)!.value, s)) }]} />
          </div>
        ) : !last && <div className="muted small" style={{ marginTop: 10 }}>{t('sport.noWeight')}</div>}
      </div>
      {weights.length > 0 && (
        <div className="list" style={{ marginTop: 10 }}>
          {[...weights].reverse().slice(0, 5).map((w) => (
            <button key={w.date} className="list-row" onClick={() => { setWDate(w.date); setWOpen(true) }}>
              <span className="grow muted">{fmt(w.date, s.lang, 'd MMMM, EEE')}</span>
              <b>{showWeight(w.value, s)} {unitW}</b>
            </button>
          ))}
        </div>
      )}
      <div className="dim small" style={{ margin: '10px 4px 0', lineHeight: 1.45 }}>{t('sport.bodyNote')}</div>

      {/* Замеры */}
      <div className="spread">
        <div className="section-title">{t('sport.measurements')}</div>
        <button className="btn ghost small" onClick={() => setFieldsOpen(true)}>{t('sport.editFields')}</button>
      </div>
      <div className="card">
        <div className="spread" style={{ marginBottom: 10 }}>
          <span className={due ? 'pink small' : 'muted small'} style={{ fontWeight: due ? 700 : 400 }}>
            {due ? t('sport.measureDue') : t('sport.nextMeasure', { date: fmt(nextM, s.lang) })}
          </span>
          <button className="btn primary" onClick={() => { setMEdit(undefined); setMOpen(true) }}><Icon name="plus" size={20} /></button>
        </div>
        {measures.length === 0 ? <div className="muted small">{t('sport.noMeasurements')} {t('sport.measurementsHint')}</div> : (
          <>
            <div className="chips" style={{ marginBottom: 10 }}>
              {fields.map((f) => <button key={f} className={'chip' + (f === curField ? ' active' : '')} onClick={() => setField(f)}>{f}</button>)}
            </div>
            {measures.filter((m) => m.values[curField] !== undefined).length > 1 && (
              <LineChart labels={measures.filter((m) => m.values[curField] !== undefined).map((m) => fmt(m.date, s.lang, 'd.MM'))}
                series={[{ values: measures.filter((m) => m.values[curField] !== undefined).map((m) => showLength(m.values[curField], s)), color: '#3DA9FC' }]} />
            )}
          </>
        )}
      </div>
      {measures.length > 0 && (
        <div className="list" style={{ marginTop: 10 }}>
          {[...measures].reverse().slice(0, 6).map((m) => (
            <button key={m.id} className="list-row" onClick={() => { setMEdit(m); setMOpen(true) }}>
              <span className="muted small" style={{ width: 70 }}>{fmt(m.date, s.lang, 'd MMM')}</span>
              <span className="grow small">
                {fields.filter((f) => m.values[f] !== undefined).map((f) => `${f} ${showLength(m.values[f], s)}`).join(' · ')}
              </span>
              <span className="dim small">{unitL}</span>
            </button>
          ))}
        </div>
      )}

      <WeightSheet open={wOpen} date={wDate} onClose={() => setWOpen(false)} />
      <MeasureSheet open={mOpen} m={mEdit} onClose={() => setMOpen(false)} />
      <FieldsSheet open={fieldsOpen} onClose={() => setFieldsOpen(false)} />
    </div>
  )
}

function MeasureSheet({ open, m, onClose }: { open: boolean; m?: Measurement; onClose: () => void }) {
  const { t } = useTranslation()
  const s = useSettings()
  const [date, setDate] = useState(todayISO())
  const [vals, setVals] = useState<Record<string, string>>({})
  useEffect(() => {
    if (!open) return
    setDate(m?.date ?? todayISO())
    setVals(Object.fromEntries(Object.entries(m?.values ?? {}).map(([k, v]) => [k, String(showLength(v, s))])))
  }, [open, m]) // eslint-disable-line react-hooks/exhaustive-deps

  async function save() {
    const values: Record<string, number> = {}
    for (const [k, v] of Object.entries(vals)) { const n = num(v); if (n) values[k] = parseLength(n, s) }
    if (!Object.keys(values).length) return
    if (m) await db.measurements.update(m.id, { date, values })
    else await db.measurements.add({ id: uid(), date, values })
    onClose()
  }
  async function remove() {
    if (m && confirm(t('finance.deleteConfirm'))) { await db.measurements.delete(m.id); onClose() }
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('sport.addMeasurement')}>
      <div className="stack">
        <div className="field"><label>{t('finance.date')}</label><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></div>
        <div className="vb-grid" style={{ gap: 12 }}>
          {s.measurementFields.map((f) => (
            <div key={f} className="field">
              <label>{f}, {t(`units.${s.lengthUnit}`)}</label>
              <input inputMode="decimal" value={vals[f] ?? ''} onChange={(e) => setVals({ ...vals, [f]: e.target.value })} />
            </div>
          ))}
        </div>
        <button className="btn primary block" onClick={save}>{t('common.save')}</button>
        {m && <button className="btn danger block" onClick={remove}>{t('common.delete')}</button>}
      </div>
    </Sheet>
  )
}

function FieldsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const s = useSettings()
  const [v, setV] = useState('')
  useEffect(() => { if (open) setV(s.measurementFields.join(', ')) }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  async function save() {
    const list = v.split(',').map((x) => x.trim()).filter(Boolean)
    if (list.length) await updateSettings({ measurementFields: [...new Set(list)] })
    onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} title={t('sport.editFields')}>
      <div className="stack">
        <input value={v} onChange={(e) => setV(e.target.value)} />
        <div className="dim small">{t('sport.fieldsHint')}</div>
        <button className="btn primary block" onClick={save}>{t('common.save')}</button>
      </div>
    </Sheet>
  )
}
