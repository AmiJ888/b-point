/* ==========================================================
   Настройки. Все изменения сохраняются сразу.
   Этап 1: язык, даты, экзамены, единицы, Помодоро.
   Сферы, привычки, фразы, экспорт/импорт — на следующих этапах.
   ========================================================== */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../../db/db'
import { Icon } from '../../components/Icon'
import { CurrencyPicker } from '../finance/FinanceScreen'
import { num } from '../../lib/units'
import { updateSettings, useSettings } from '../../lib/store'
import { Header, Segmented } from '../../components/ui'
import type { ExamId, Lang } from '../../db/types'

/** Поле с числом: сохраняет только корректное число. */
function NumberField({ label, value, onSave, step = 1 }: { label: string; value: number; onSave: (n: number) => void; step?: number }) {
  return (
    <div className="field grow">
      <label>{label}</label>
      <input type="number" inputMode="decimal" step={step} defaultValue={value}
        onBlur={(e) => { const n = parseFloat(e.target.value.replace(',', '.')); if (!isNaN(n) && n > 0) onSave(n) }} />
    </div>
  )
}

export function SettingsScreen() {
  const { t } = useTranslation()
  const s = useSettings()
  const exams = useLiveQuery(() => db.exams.toArray().then((a) => a.sort((x, y) => (x.id < y.id ? 1 : -1))), []) ?? []
  const setExam = (id: ExamId, patch: Partial<{ date: string; target: number }>) => db.exams.update(id, patch)

  return (
    <div className="screen">
      <Header title={t('more.settings')} back />

      <div className="section-title">{t('settings.language')}</div>
      <Segmented<Lang> value={s.lang} onChange={(lang) => updateSettings({ lang })}
        options={[{ value: 'ru', label: 'Русский' }, { value: 'en', label: 'English' }]} />

      <div className="section-title">{t('settings.challenge')}</div>
      <div className="card row">
        <div className="field grow">
          <label>{t('settings.challengeStart')}</label>
          <input type="date" value={s.challengeStart}
            onChange={(e) => e.target.value && e.target.value < s.challengeEnd && updateSettings({ challengeStart: e.target.value })} />
        </div>
        <div className="field grow">
          <label>{t('settings.challengeEnd')}</label>
          <input type="date" value={s.challengeEnd}
            onChange={(e) => e.target.value && e.target.value > s.challengeStart && updateSettings({ challengeEnd: e.target.value })} />
        </div>
      </div>

      <div className="section-title">{t('settings.exams')}</div>
      <div className="stack">
        {exams.map((e) => (
          <div key={e.id} className="card row">
            <div className="field grow">
              <label>{t('settings.examDate', { exam: e.name })}</label>
              <input type="date" value={e.date} onChange={(ev) => ev.target.value && setExam(e.id, { date: ev.target.value })} />
            </div>
            <NumberField key={e.target} label={t('settings.examTarget', { exam: e.name })} value={e.target}
              step={e.id === 'ielts' ? 0.5 : 10} onSave={(target) => setExam(e.id, { target })} />
          </div>
        ))}
      </div>

      <div className="section-title">{t('settings.units')}</div>
      <div className="card stack">
        <div className="spread">
          <span>{t('settings.weight')}</span>
          <div style={{ width: 170 }}>
            <Segmented value={s.weightUnit} onChange={(weightUnit) => updateSettings({ weightUnit })}
              options={[{ value: 'kg', label: t('units.kg') }, { value: 'lb', label: t('units.lb') }]} />
          </div>
        </div>
        <div className="spread">
          <span>{t('settings.length')}</span>
          <div style={{ width: 170 }}>
            <Segmented value={s.lengthUnit} onChange={(lengthUnit) => updateSettings({ lengthUnit })}
              options={[{ value: 'cm', label: t('units.cm') }, { value: 'in', label: t('units.in') }]} />
          </div>
        </div>
      </div>

      <div className="section-title">{t('settings.pomodoro')}</div>
      <div className="card row">
        <NumberField label={t('settings.pomodoroWork')} value={s.pomodoroWork} onSave={(pomodoroWork) => updateSettings({ pomodoroWork })} />
        <NumberField label={t('settings.pomodoroBreak')} value={s.pomodoroBreak} onSave={(pomodoroBreak) => updateSettings({ pomodoroBreak })} />
      </div>

      <div className="section-title">{t('track.finance')}</div>
      <div className="card stack">
        <div className="muted small">{t('finance.currency')}</div>
        <CurrencyPicker />
        <div className="field">
          <label>{t('settings.budget')}{s.currency ? `, ${s.currency}` : ''}</label>
          <input type="number" inputMode="decimal" defaultValue={s.monthlyBudget ?? ''}
            onBlur={(e) => updateSettings({ monthlyBudget: num(e.target.value) })} />
        </div>
      </div>

      <div className="section-title">{t('settings.habits')}</div>
      <Link to="/track/habits" className="list list-row">
        <span className="grow">{t('settings.habits')}</span>
        <Icon name="chevron" size={18} className="chev" />
      </Link>

      <QuotesEditor />

      <div className="section-title">{t('settings.data')}</div>
      <div className="card muted small">
        {t('settings.storedLocally')}
        <div className="dim" style={{ marginTop: 6 }}>{t('settings.version')}: {__APP_VERSION__}</div>
      </div>
    </div>
  )
}

/** Свои мотивационные фразы: добавить / удалить. */
function QuotesEditor() {
  const { t } = useTranslation()
  const quotes = useLiveQuery(() => db.quotes.toArray(), []) ?? []
  const [text, setText] = useState('')
  const add = async () => {
    if (!text.trim()) return
    await db.quotes.add({ id: uid(), text: text.trim() })
    setText('')
  }
  return (
    <>
      <div className="section-title">{t('settings.quotes')}</div>
      <div className="stack">
        {quotes.length > 0 && (
          <div className="list">
            {quotes.map((q) => (
              <div key={q.id} className="list-row">
                <span className="grow">{q.text}</span>
                <button className="icon-btn dim" onClick={() => db.quotes.delete(q.id)} aria-label={t('common.delete')}><Icon name="trash" size={20} /></button>
              </div>
            ))}
          </div>
        )}
        <div className="row">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('settings.quotePlaceholder')} onKeyDown={(e) => e.key === 'Enter' && add()} />
          <button className="btn" onClick={add} aria-label={t('common.add')}><Icon name="plus" /></button>
        </div>
        <div className="dim small" style={{ paddingLeft: 4 }}>{t('settings.quotesHint')}</div>
      </div>
    </>
  )
}
