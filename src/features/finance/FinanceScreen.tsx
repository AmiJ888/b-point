/* «Финансы» (вкладка в Трекинге): Траты · Цели · Хотелки. При первом входе — выбор валюты. */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { updateSettings, useSettings } from '../../lib/store'
import { Segmented } from '../../components/ui'
import { Spending } from './Spending'
import { FinGoals } from './FinGoals'
import { Wishes } from './Wishes'

const CURRENCIES = ['₸', '₽', 'сом', '$', '€', '₴', '£', 'so‘m']
type Tab = 'expenses' | 'goals' | 'wishes'

export function CurrencyPicker() {
  const { t } = useTranslation()
  const s = useSettings()
  const [other, setOther] = useState('')
  return (
    <div className="stack">
      <div className="chips">
        {CURRENCIES.map((c) => (
          <button key={c} className={'chip' + (s.currency === c ? ' active' : '')} style={{ minHeight: 44, minWidth: 56, justifyContent: 'center' }}
            onClick={() => updateSettings({ currency: c })}>{c}</button>
        ))}
      </div>
      <div className="row">
        <input value={other} onChange={(e) => setOther(e.target.value)} placeholder={t('finance.otherCurrency')} maxLength={6} />
        <button className="btn" disabled={!other.trim()} onClick={() => updateSettings({ currency: other.trim() })}>{t('common.save')}</button>
      </div>
    </div>
  )
}

export function FinanceScreen() {
  const { t } = useTranslation()
  const s = useSettings()
  const [tab, setTab] = useState<Tab>('expenses')

  if (!s.currency) {
    return (
      <div className="card">
        <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 14 }}>{t('finance.currencyTitle')}</div>
        <CurrencyPicker />
      </div>
    )
  }
  return (
    <div>
      <Segmented<Tab> value={tab} onChange={setTab}
        options={(['expenses', 'goals', 'wishes'] as Tab[]).map((v) => ({ value: v, label: t(`finance.${v}`) }))} />
      <div style={{ marginTop: 16 }}>
        {tab === 'expenses' && <Spending />}
        {tab === 'goals' && <FinGoals />}
        {tab === 'wishes' && <Wishes />}
      </div>
    </div>
  )
}
