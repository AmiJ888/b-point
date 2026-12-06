/* Траты по месяцам: итоги, бюджет, «куда ушли деньги», история. */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { addMonths, format } from 'date-fns'
import { db } from '../../db/db'
import type { Transaction } from '../../db/types'
import { updateSettings, useSettings } from '../../lib/store'
import { dfLocale, fmt, fromISO, todayISO } from '../../lib/dates'
import { money } from '../../lib/money'
import { num } from '../../lib/units'
import { ProgressBar, Sheet } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { TxSheet } from './TxSheet'

export function Spending() {
  const { t } = useTranslation()
  const s = useSettings()
  const [month, setMonth] = useState(() => todayISO().slice(0, 7)) // 'yyyy-MM'
  const txs = useLiveQuery(() => db.transactions.where('date').startsWith(month).toArray(), [month]) ?? []
  const cats = useLiveQuery(() => db.finCategories.toArray(), []) ?? []
  const [open, setOpen] = useState(false)
  const [edit, setEdit] = useState<Transaction | undefined>()
  const [budgetOpen, setBudgetOpen] = useState(false)
  const m = (n: number) => money(n, s.currency, s.lang)

  const spent = txs.filter((x) => x.type === 'expense').reduce((a, x) => a + x.amount, 0)
  const earned = txs.filter((x) => x.type === 'income').reduce((a, x) => a + x.amount, 0)

  // Суммы по категориям расходов
  const byCat = new Map<string, number>()
  txs.filter((x) => x.type === 'expense').forEach((x) => byCat.set(x.categoryId, (byCat.get(x.categoryId) ?? 0) + x.amount))
  const catRows = [...byCat.entries()].sort((a, b) => b[1] - a[1])

  // История по дням
  const days = [...new Set(txs.map((x) => x.date))].sort().reverse()
  const shift = (d: number) => setMonth(format(addMonths(fromISO(month + '-01'), d), 'yyyy-MM'))
  const monthLabel = format(fromISO(month + '-01'), 'LLLL yyyy', { locale: dfLocale(s.lang) })

  return (
    <div>
      <div className="spread" style={{ marginBottom: 10 }}>
        <button className="icon-btn" onClick={() => shift(-1)} aria-label="prev"><Icon name="back" /></button>
        <div style={{ fontWeight: 700, fontSize: 17 }}>{monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}</div>
        <button className="icon-btn" onClick={() => shift(1)} aria-label="next"><Icon name="chevron" /></button>
      </div>

      <div className="card neon">
        <div className="muted small">{t('finance.spent')}</div>
        <div className="big-num neon-text" style={{ fontSize: 40, margin: '6px 0 12px' }}>{m(spent)}</div>
        <div className="row small">
          <div className="grow"><div className="muted">{t('finance.earned')}</div><div className="blue" style={{ fontWeight: 700, fontSize: 16 }}>{m(earned)}</div></div>
          <div className="grow"><div className="muted">{t('finance.balance')}</div><div style={{ fontWeight: 700, fontSize: 16 }}>{m(earned - spent)}</div></div>
        </div>
        <div style={{ marginTop: 14 }}>
          {s.monthlyBudget ? (
            <button className="block" style={{ width: '100%', textAlign: 'left' }} onClick={() => setBudgetOpen(true)}>
              <div className="spread small" style={{ marginBottom: 6 }}>
                <span className="muted">{t('finance.budget')}: {m(s.monthlyBudget)}</span>
                <span className={spent > s.monthlyBudget ? 'pink' : 'muted'}>
                  {spent > s.monthlyBudget ? t('finance.budgetOver', { sum: m(spent - s.monthlyBudget) }) : t('finance.budgetLeft', { sum: m(s.monthlyBudget - spent) })}
                </span>
              </div>
              <ProgressBar value={spent / s.monthlyBudget} />
            </button>
          ) : (
            <button className="btn ghost" style={{ padding: 0 }} onClick={() => setBudgetOpen(true)}>+ {t('finance.setBudget')}</button>
          )}
        </div>
      </div>

      {catRows.length > 0 && (
        <>
          <div className="section-title">{t('finance.byCategory')}</div>
          <div className="card stack" style={{ gap: 14 }}>
            {catRows.map(([id, sum]) => {
              const c = cats.find((x) => x.id === id)
              return (
                <div key={id}>
                  <div className="spread" style={{ marginBottom: 6 }}>
                    <span>{c?.emoji} {c?.name}</span>
                    <span style={{ fontWeight: 600 }}>{m(sum)} <span className="dim small">{Math.round((sum / spent) * 100)}%</span></span>
                  </div>
                  <ProgressBar value={sum / catRows[0][1]} />
                </div>
              )
            })}
          </div>
        </>
      )}

      <div className="section-title">{t('finance.history')}</div>
      {days.length === 0 && <div className="card empty">{t('finance.noTx')}</div>}
      {days.map((d) => (
        <div key={d} style={{ marginBottom: 12 }}>
          <div className="muted small" style={{ margin: '0 4px 6px' }}>{fmt(d, s.lang, 'd MMMM, EEEE')}</div>
          <div className="list">
            {txs.filter((x) => x.date === d).map((x) => {
              const c = cats.find((y) => y.id === x.categoryId)
              return (
                <button key={x.id} className="list-row" onClick={() => { setEdit(x); setOpen(true) }}>
                  <span style={{ fontSize: 22 }}>{c?.emoji}</span>
                  <span className="grow">
                    <div>{c?.name}</div>
                    {x.note && <div className="muted small">{x.note}</div>}
                  </span>
                  <span style={{ fontWeight: 700 }} className={x.type === 'income' ? 'blue' : ''}>{x.type === 'income' ? '+' : '−'}{m(x.amount)}</span>
                </button>
              )
            })}
          </div>
        </div>
      ))}

      <button className="compose-btn" onClick={() => { setEdit(undefined); setOpen(true) }} aria-label={t('finance.addTx')}><Icon name="plus" size={28} /></button>
      <TxSheet open={open} tx={edit} onClose={() => setOpen(false)} />
      <BudgetSheet open={budgetOpen} onClose={() => setBudgetOpen(false)} />
    </div>
  )
}

function BudgetSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const s = useSettings()
  const [v, setV] = useState('')
  return (
    <Sheet open={open} onClose={onClose} title={t('finance.budget')}>
      <div className="stack">
        <div className="amount-input">
          <input inputMode="decimal" defaultValue={s.monthlyBudget ?? ''} onChange={(e) => setV(e.target.value)} placeholder="0" autoFocus />
          <span>{s.currency}</span>
        </div>
        <button className="btn primary block" onClick={() => { updateSettings({ monthlyBudget: num(v) ?? s.monthlyBudget }); onClose() }}>{t('common.save')}</button>
      </div>
    </Sheet>
  )
}
