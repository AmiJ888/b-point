/* Записать вес (на любую дату). */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../db/db'
import { Sheet } from '../../components/ui'
import { todayISO } from '../../lib/dates'
import { num, parseWeight, showWeight } from '../../lib/units'
import { useSettings } from '../../lib/store'

export function WeightSheet({ open, date, title, text, onClose, onLater, laterLabel }: {
  open: boolean
  date?: string
  title?: string
  text?: string
  onClose: () => void
  onLater?: () => void
  laterLabel?: string
}) {
  const { t } = useTranslation()
  const s = useSettings()
  const [d, setD] = useState(todayISO())
  const [v, setV] = useState('')

  useEffect(() => {
    if (!open) return
    const day = date ?? todayISO()
    setD(day)
    db.weights.get(day).then((w) => setV(w ? String(showWeight(w.value, s)) : ''))
  }, [open, date]) // eslint-disable-line react-hooks/exhaustive-deps

  async function save() {
    const n = num(v)
    if (!n) return
    await db.weights.put({ date: d, value: parseWeight(n, s) })
    onClose()
  }

  return (
    <Sheet open={open} onClose={onLater ?? onClose} title={title ?? t('sport.addWeight')}>
      <div className="stack">
        {text && <div className="muted" style={{ lineHeight: 1.5 }}>{text}</div>}
        <div className="amount-input">
          <input inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} placeholder="0.0" autoFocus />
          <span>{t(`units.${s.weightUnit}`)}</span>
        </div>
        <div className="field"><label>{t('finance.date')}</label><input type="date" value={d} onChange={(e) => e.target.value && setD(e.target.value)} /></div>
        <button className="btn primary block" disabled={!num(v)} onClick={save}>{t('common.save')}</button>
        {onLater && <button className="btn ghost block" onClick={onLater}>{laterLabel ?? t('sport.weighLater')}</button>}
      </div>
    </Sheet>
  )
}
