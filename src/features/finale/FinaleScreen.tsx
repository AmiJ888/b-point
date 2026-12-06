/* ==========================================================
   «Фиксация версии».
   До даты фиксации: отсчёт + запечатанное письмо себе (можно написать и запечатать).
   В день фиксации и после: итоги 90 дней, «было → стало», фото до/после,
   колесо декабрь vs сейчас, Точка Б и открытое письмо.
   ========================================================== */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, kvGet, kvSet } from '../../db/db'
import { useSettings } from '../../lib/store'
import { getChallenge, isFinaleOpen } from '../../lib/challenge'
import { addDaysISO, fmt, todayISO } from '../../lib/dates'
import { bestStreak, dayRatio, logSet } from '../../lib/habits'
import { showWeight } from '../../lib/units'
import { Header, Logo } from '../../components/ui'
import { Wheel } from '../goals/Spheres'

interface Letter { text: string; sealedAt: string }

export function FinaleScreen() {
  const s = useSettings()
  return isFinaleOpen(s) ? <Finale /> : <Locked />
}

function Locked() {
  const { t } = useTranslation()
  const s = useSettings()
  const letter = useLiveQuery(() => kvGet<Letter | null>('letter', null), [])
  const [draft, setDraft] = useState('')
  const [writing, setWriting] = useState(false)
  const c = getChallenge(s)

  async function seal() {
    if (!draft.trim() || !confirm(t('finale.letterSealConfirm'))) return
    await kvSet('letter', { text: draft.trim(), sealedAt: new Date().toISOString() })
    setWriting(false)
  }

  return (
    <div className="screen">
      <Header title={t('finale.title')} back />
      <div className="card neon" style={{ textAlign: 'center', padding: 28 }}>
        <div style={{ fontSize: 44 }}>🔒</div>
        <div style={{ fontWeight: 800, fontSize: 20, marginTop: 8 }}>{t('finale.lockedTitle')}</div>
        <div className="muted" style={{ marginTop: 8, lineHeight: 1.5 }}>
          {t('finale.lockedText', { date: fmt(s.challengeEnd, s.lang, 'd MMMM'), days: t('common.days', { count: c.left }) })}
        </div>
        <div className="big-num neon-text" style={{ marginTop: 16 }}>{c.left}</div>
      </div>

      <div className="section-title">✉️ {t('finale.letter')}</div>
      {letter ? (
        <div className="card letter sealed">{t('finale.letterSealed', { date: fmt(s.challengeEnd, s.lang, 'd MMMM') })}</div>
      ) : writing ? (
        <div className="stack">
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t('onboarding.letterPlaceholder')} style={{ minHeight: 240 }} autoFocus />
          <button className="btn primary block" disabled={!draft.trim()} onClick={seal}>🔒 {t('finale.letterSeal')}</button>
        </div>
      ) : (
        <div className="card stack">
          <div className="muted">{t('finale.letterNone')}</div>
          <button className="btn primary" onClick={() => setWriting(true)}>{t('finale.letterWrite')}</button>
        </div>
      )}
    </div>
  )
}

function Finale() {
  const { t } = useTranslation()
  const s = useSettings()
  const [showLetter, setShowLetter] = useState(false)
  const d = useLiveQuery(async () => {
    const [weights, sessions, workouts, habits, logs, mocks, exams, milestones, projects, finGoals, notes, photos, spheres, letter, manifesto] = await Promise.all([
      db.weights.orderBy('date').toArray(), db.focusSessions.toArray(), db.workouts.count(), db.habits.toArray(), db.habitLogs.toArray(),
      db.mockTests.orderBy('date').toArray(), db.exams.toArray(), db.milestones.filter((m) => m.done).count(),
      db.projects.filter((p) => p.status === 'done').count(), db.finGoals.filter((g) => g.saved >= g.target).count(),
      db.notes.filter((n) => !!n.text.trim()).count(), db.photos.orderBy('date').toArray(), db.spheres.orderBy('order').toArray(),
      kvGet<Letter | null>('letter', null), kvGet('manifesto', ''),
    ])
    const done = logSet(logs)
    const end = todayISO() < s.challengeEnd ? todayISO() : s.challengeEnd
    const ratios: number[] = []
    for (let day = s.challengeStart; day <= end; day = addDaysISO(day, 1)) { const r = dayRatio(habits, done, day); if (r !== null) ratios.push(r) }
    return {
      weights, studyH: Math.round(sessions.reduce((a, x) => a + x.minutes, 0) / 60), workouts,
      bestStreak: Math.max(0, ...habits.map((h) => bestStreak(h, done, end))),
      habitsPct: ratios.length ? Math.round((ratios.reduce((a, x) => a + x, 0) / ratios.length) * 100) : 0,
      goals: milestones + projects + finGoals, notes, mocks, exams, photos, spheres, letter, manifesto,
    }
  }, [s.challengeStart, s.challengeEnd])
  if (!d) return <div className="screen" />

  const c = getChallenge(s)
  const w0 = d.weights.find((w) => w.date >= s.challengeStart) ?? d.weights[0]
  const w1 = d.weights[d.weights.length - 1]
  const wasNow = { weight: !!(w0 && w1 && w0.date !== w1.date), mocks: d.mocks.length > 0 }
  const p0 = d.photos[0]
  const p1 = d.photos[d.photos.length - 1]
  const tiles = [
    [c.total, t('finale.days')], [d.studyH, t('finale.studyHours')], [d.workouts, t('finale.workouts')],
    [`🔥${d.bestStreak}`, t('finale.bestStreak')], [`${d.habitsPct}%`, t('finale.habitsPct')], [d.goals, t('finale.goalsDone')],
    [d.notes, t('finale.journal')],
  ] as const

  return (
    <div className="screen">
      <Header title="" back />
      <div className="finale-hero">
        <Logo size={96} />
        <div className="neon-text" style={{ fontSize: 30, fontWeight: 900, marginTop: 18, lineHeight: 1.15 }}>{t('finale.hero')}</div>
        <div className="blue" style={{ marginTop: 8 }}>{fmt(s.challengeStart, s.lang, 'd MMM yyyy')} → {fmt(s.challengeEnd, s.lang, 'd MMM yyyy')}</div>
        <div className="muted" style={{ marginTop: 10 }}>{t('finale.heroSub', { days: t('common.days', { count: c.total }) })}</div>
      </div>

      <div className="section-title">{t('finale.results')}</div>
      <div className="finale-grid">
        {tiles.map(([v, l]) => <div key={l} className="card tight"><b>{v}</b><span>{l}</span></div>)}
      </div>

      {(wasNow.weight || wasNow.mocks) && <div className="section-title">{t('finale.wasNow')}</div>}
      {(wasNow.weight || wasNow.mocks) && <div className="list">
        {w0 && w1 && w0.date !== w1.date && (
          <div className="list-row"><span className="grow">{t('finale.weight')}</span>
            <span>{showWeight(w0.value, s)} → <b className="pink">{showWeight(w1.value, s)}</b> {t(`units.${s.weightUnit}`)}</span></div>
        )}
        {d.exams.map((e) => {
          const m = d.mocks.filter((x) => x.examId === e.id)
          if (!m.length) return null
          return <div key={e.id} className="list-row"><span className="grow">{e.name}</span><span>{m[0].total} → <b className="pink">{m[m.length - 1].total}</b> / {e.target}</span></div>
        })}
      </div>}

      {p0 && p1 && p0.id !== p1.id && (
        <>
          <div className="section-title">{t('finale.photos')}</div>
          <div className="row" style={{ alignItems: 'stretch' }}>
            {[p0, p1].map((p) => (
              <div key={p.id} className="vb-card grow"><img src={p.data} alt="" /><div className="cap">{fmt(p.date, s.lang, 'd MMM')}</div></div>
            ))}
          </div>
        </>
      )}

      <div className="section-title">{t('finale.wheel')}</div>
      <div className="card"><Wheel spheres={d.spheres} /></div>

      {d.manifesto && (
        <>
          <div className="section-title">{t('finale.pointB')}</div>
          <div className="card version-card" style={{ lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{d.manifesto}</div>
        </>
      )}

      {d.letter && (
        <>
          <div className="section-title">✉️ {t('finale.letter')}</div>
          {showLetter ? (
            <div className="card letter" style={{ whiteSpace: 'pre-wrap' }}>
              <div className="dim small" style={{ marginBottom: 10 }}>{fmt(d.letter.sealedAt.slice(0, 10), s.lang, 'd MMMM yyyy')}</div>
              {d.letter.text}
            </div>
          ) : (
            <button className="btn primary block" style={{ minHeight: 56 }} onClick={() => setShowLetter(true)}>✉️ {t('finale.letterOpen')}</button>
          )}
        </>
      )}
    </div>
  )
}
