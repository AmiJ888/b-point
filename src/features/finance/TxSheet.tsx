/* Шторка добавления / редактирования траты или дохода. */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../../db/db'
import type { Transaction, TxType } from '../../db/types'
import { Segmented, Sheet } from '../../components/ui'
import { todayISO } from '../../lib/dates'
import { num } from '../../lib/units'
import { useSettings } from '../../lib/store'

export function TxSheet({ open, tx, onClose }: { open: boolean; tx?: Transaction; onClose: () => void }) {
  const { t } = useTranslation()
  const s = useSettings()
  const cats = useLiveQuery(() => db.finCategories.orderBy('order').toArray(), []) ?? []
  const [type, setType] = useState<TxType>('expense')
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [date, setDate] = useState(todayISO())
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!open) return
    setType(tx?.type ?? 'expense')
    setAmount(tx ? String(tx.amount) : '')
    setCategoryId(tx?.categoryId ?? '')
    setDate(tx?.date ?? todayISO())
    setNote(tx?.note ?? '')
  }, [open, tx])

  const list = cats.filter((c) => c.type === type)
  const cat = list.find((c) => c.id === categoryId) ? categoryId : list[0]?.id ?? ''
  const value = num(amount)

  async function save() {
    if (!value || !cat) return
    const data = { type, amount: value, categoryId: cat, date, note: note.trim() || undefined }
    if (tx) await db.transactions.update(tx.id, data)
    else await db.transactions.add({ id: uid(), ...data })
    onClose()
  }

  async function remove() {
    if (tx && confirm(t('finance.deleteConfirm'))) { await db.transactions.delete(tx.id); onClose() }
  }

  return (
    <Sheet open={open} onClose={onClose} title={tx ? t('common.edit') : t('finance.addTx')}>
      <div className="stack">
        <Segmented<TxType> value={type} onChange={(v) => { setType(v); setCategoryId('') }}
          options={[{ value: 'expense', label: t('finance.expense') }, { value: 'income', label: t('finance.income') }]} />
        <div className="amount-input">
          <input type="text" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" autoFocus={!tx} />
          <span>{s.currency}</span>
        </div>
        <div className="cat-grid">
          {list.map((c) => (
            <button key={c.id} className={'cat' + (cat === c.id ? ' active' : '')} onClick={() => setCategoryId(c.id)}>
              <span style={{ fontSize: 24 }}>{c.emoji}</span>
              <span>{c.name}</span>
            </button>
          ))}
        </div>
        <div className="row">
          <div className="field" style={{ width: 160 }}>
            <label>{t('finance.date')}</label>
            <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </div>
          <div className="field grow">
            <label>{t('finance.note')}</label>
            <input value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </div>
        <button className="btn primary block" disabled={!value} onClick={save}>{t('common.save')}</button>
        {tx && <button className="btn danger block" onClick={remove}>{t('common.delete')}</button>}
      </div>
    </Sheet>
  )
}
