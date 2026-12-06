/* ==========================================================
   Онбординг (первый запуск), 7 шагов:
   1 язык → 2 концепция → 3 даты и цели → 4 стартовый вес и замеры →
   5 привычки → 6 колесо баланса → 7 письмо себе.
   Данные каждого шага сохраняются сразу, поэтому ничего не теряется.
   ========================================================== */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, kvSet, uid } from '../../db/db'
import { localizeSeed } from '../../db/seed'
import type { ExamId, Lang } from '../../db/types'
import { updateSettings, useSettings } from '../../lib/store'
import { todayISO } from '../../lib/dates'
import { num, parseLength, parseWeight } from '../../lib/units'
import { setLanguage } from '../../i18n'
import { Logo, ProgressBar } from '../../components/ui'
import { Icon } from '../../components/Icon'

const TOTAL = 7

export function Onboarding() {
  const { t } = useTranslation()
  const [step, setStep] = useState(1)
  const next = () => setStep((s) => Math.min(TOTAL, s + 1))
  const back = () => setStep((s) => Math.max(1, s - 1))

  return (
    <div className="screen onboarding" style={{ paddingBottom: 'calc(var(--sab) + 24px)' }}>
      <div className="spread" style={{ minHeight: 44 }}>
        {step > 1 ? <button className="btn ghost" style={{ paddingLeft: 0 }} onClick={back}><Icon name="back" size={22} />{t('common.back')}</button> : <span />}
        <span className="muted small">{t('onboarding.stepOf', { n: step, total: TOTAL })}</span>
      </div>
      <ProgressBar value={step / TOTAL} />
      <div key={step} style={{ marginTop: 24, animation: 'fadeIn 0.35s var(--ease)' }}>
        {step === 1 && <LangStep onNext={next} />}
        {step === 2 && <ConceptStep onNext={next} />}
        {step === 3 && <DatesStep onNext={next} />}
        {step === 4 && <BodyStep onNext={next} />}
        {step === 5 && <HabitsStep onNext={next} />}
        {step === 6 && <WheelStep onNext={next} />}
        {step === 7 && <LetterStep />}
      </div>
    </div>
  )
}

function StepTitle({ title, text }: { title: string; text?: string }) {
  return (
    <div style={{ marginBottom: 22 }}>
      <h1 className="screen-title" style={{ marginBottom: 8 }}>{title}</h1>
      {text && <div className="muted" style={{ lineHeight: 1.5 }}>{text}</div>}
    </div>
  )
}

function LangStep({ onNext }: { onNext: () => void }) {
  const { t } = useTranslation()
  async function pick(lang: Lang) {
    setLanguage(lang)
    await updateSettings({ lang })
    await localizeSeed(lang)
    onNext()
  }
  return (
    <div className="stack" style={{ alignItems: 'center', textAlign: 'center' }}>
      <Logo size={120} />
      <div style={{ fontSize: 34, fontWeight: 800, marginTop: 10 }}>{t('app.name')}</div>
      <div className="blue" style={{ textShadow: 'var(--glow-blue)', marginBottom: 30 }}>{t('app.tagline')}</div>
      <div className="muted">{t('onboarding.chooseLang')}</div>
      <button className="btn block" style={{ minHeight: 56 }} onClick={() => pick('ru')}>🇷🇺 Русский</button>
      <button className="btn block" style={{ minHeight: 56 }} onClick={() => pick('en')}>🇬🇧 English</button>
    </div>
  )
}

function ConceptStep({ onNext }: { onNext: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="stack" style={{ minHeight: '60dvh', justifyContent: 'center' }}>
      <div className="big-num neon-text" style={{ fontSize: 120 }}>90</div>
      <h1 style={{ fontSize: 34, fontWeight: 800, margin: '10px 0 0' }}>{t('onboarding.conceptTitle')}</h1>
      <p style={{ fontSize: 20, lineHeight: 1.5, color: 'var(--muted)', margin: 0 }}>{t('onboarding.conceptText')}</p>
      <button className="btn primary block" style={{ marginTop: 30, minHeight: 54 }} onClick={onNext}>{t('onboarding.conceptCta')}</button>
    </div>
  )
}

function DatesStep({ onNext }: { onNext: () => void }) {
  const { t } = useTranslation()
  const s = useSettings()
  const exams = useLiveQuery(() => db.exams.toArray().then((a) => a.sort((x, y) => (x.id < y.id ? 1 : -1))), []) ?? []
  const setExam = (id: ExamId, patch: object) => db.exams.update(id, patch)
  return (
    <div className="stack">
      <StepTitle title={t('onboarding.datesTitle')} text={t('onboarding.datesText')} />
      <div className="card row">
        <div className="field grow">
          <label>{t('settings.challengeStart')}</label>
          <input type="date" value={s.challengeStart} onChange={(e) => e.target.value && updateSettings({ challengeStart: e.target.value })} />
        </div>
        <div className="field grow">
          <label>{t('settings.challengeEnd')}</label>
          <input type="date" value={s.challengeEnd} onChange={(e) => e.target.value && updateSettings({ challengeEnd: e.target.value })} />
        </div>
      </div>
      {exams.map((e) => (
        <div key={e.id} className="card row">
          <div className="field grow">
            <label>{t('settings.examDate', { exam: e.name })}</label>
            <input type="date" value={e.date} onChange={(ev) => ev.target.value && setExam(e.id, { date: ev.target.value })} />
          </div>
          <div className="field grow">
            <label>{t('settings.examTarget', { exam: e.name })}</label>
            <input type="number" inputMode="decimal" defaultValue={e.target}
              onBlur={(ev) => { const n = num(ev.target.value); if (n) setExam(e.id, { target: n }) }} />
          </div>
        </div>
      ))}
      <button className="btn primary block" onClick={onNext}>{t('common.next')}</button>
    </div>
  )
}

function BodyStep({ onNext }: { onNext: () => void }) {
  const { t } = useTranslation()
  const s = useSettings()
  const [weight, setWeight] = useState('')
  const [vals, setVals] = useState<Record<string, string>>({})

  async function save() {
    const today = todayISO()
    const w = num(weight)
    if (w) await db.weights.put({ date: today, value: parseWeight(w, s) })
    const values: Record<string, number> = {}
    for (const [k, v] of Object.entries(vals)) {
      const n = num(v)
      if (n) values[k] = parseLength(n, s)
    }
    if (Object.keys(values).length) await db.measurements.add({ id: uid(), date: today, values })
    onNext()
  }

  return (
    <div className="stack">
      <StepTitle title={t('onboarding.bodyTitle')} text={t('onboarding.bodyText')} />
      <div className="card stack">
        <div className="field">
          <label>{t('settings.weight')}, {t(`units.${s.weightUnit}`)}</label>
          <input type="number" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
        </div>
        <div className="vb-grid" style={{ gap: 12 }}>
          {s.measurementFields.map((f) => (
            <div key={f} className="field">
              <label>{f}, {t(`units.${s.lengthUnit}`)}</label>
              <input type="number" inputMode="decimal" value={vals[f] ?? ''} onChange={(e) => setVals({ ...vals, [f]: e.target.value })} />
            </div>
          ))}
        </div>
      </div>
      <button className="btn primary block" onClick={save}>{t('common.next')}</button>
      <button className="btn ghost block" onClick={onNext}>{t('common.skip')}</button>
    </div>
  )
}

interface Template { emoji: string; name: string; sphere: string }

function HabitsStep({ onNext }: { onNext: () => void }) {
  const { t } = useTranslation()
  const templates = t('habitTemplates', { returnObjects: true }) as Template[]
  const [picked, setPicked] = useState<Template[]>([])
  const [custom, setCustom] = useState('')
  const has = (x: Template) => picked.some((p) => p.name === x.name)
  const toggle = (x: Template) => setPicked((p) => (has(x) ? p.filter((y) => y.name !== x.name) : [...p, x]))

  function addCustom() {
    if (!custom.trim()) return
    setPicked((p) => [...p, { emoji: '✨', name: custom.trim(), sphere: '' }])
    setCustom('')
  }

  async function save() {
    const today = todayISO()
    let order = Date.now()
    await db.habits.bulkAdd(picked.map((p) => ({
      id: uid(), name: p.name, emoji: p.emoji, sphereId: p.sphere ? `sph-${p.sphere}` : undefined,
      days: [], order: order++, createdAt: today,
    })))
    onNext()
  }

  const customs = picked.filter((p) => !templates.some((x) => x.name === p.name))
  return (
    <div className="stack">
      <StepTitle title={t('onboarding.habitsTitle')} text={t('onboarding.habitsText')} />
      <div className="chips">
        {[...templates, ...customs].map((x) => (
          <button key={x.name} className={'chip' + (has(x) ? ' active' : '')} onClick={() => toggle(x)} style={{ minHeight: 44 }}>
            {x.emoji} {x.name}
          </button>
        ))}
      </div>
      <div className="row">
        <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={t('onboarding.customHabit')}
          onKeyDown={(e) => e.key === 'Enter' && addCustom()} />
        <button className="btn" onClick={addCustom} aria-label={t('common.add')}><Icon name="plus" /></button>
      </div>
      <button className="btn primary block" onClick={save}>{t('common.next')}</button>
    </div>
  )
}

function WheelStep({ onNext }: { onNext: () => void }) {
  const { t } = useTranslation()
  const spheres = useLiveQuery(() => db.spheres.orderBy('order').toArray(), []) ?? []
  const [r, setR] = useState<Record<string, number>>({})

  async function save() {
    const ratings = Object.fromEntries(spheres.map((s) => [s.id, r[s.id] ?? 5]))
    await db.wheelRatings.add({ id: uid(), date: todayISO(), ratings })
    onNext()
  }

  return (
    <div className="stack">
      <StepTitle title={t('onboarding.wheelTitle')} text={t('onboarding.wheelText')} />
      <div className="card stack" style={{ gap: 18 }}>
        {spheres.map((s) => (
          <div key={s.id}>
            <div className="spread" style={{ marginBottom: 6 }}>
              <span>{s.emoji} {s.name}</span>
              <span className="pink" style={{ fontWeight: 800, fontSize: 18 }}>{r[s.id] ?? 5}</span>
            </div>
            <input type="range" min={1} max={10} value={r[s.id] ?? 5} onChange={(e) => setR({ ...r, [s.id]: +e.target.value })} />
          </div>
        ))}
      </div>
      <button className="btn primary block" onClick={save}>{t('common.next')}</button>
    </div>
  )
}

function LetterStep() {
  const { t } = useTranslation()
  const [text, setText] = useState('')

  async function finish() {
    if (text.trim()) await kvSet('letter', { text: text.trim(), sealedAt: new Date().toISOString() })
    await updateSettings({ onboarded: true })
  }

  return (
    <div className="stack">
      <StepTitle title={t('onboarding.letterTitle')} text={t('onboarding.letterText')} />
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={t('onboarding.letterPlaceholder')} style={{ minHeight: 260 }} />
      <button className="btn primary block" style={{ minHeight: 54 }} onClick={finish}>{t('onboarding.finish')} 🚀</button>
      {!text.trim() && <button className="btn ghost block" onClick={finish}>{t('common.later')}</button>}
    </div>
  )
}
