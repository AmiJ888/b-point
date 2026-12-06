/* ==========================================================
   Статистика: все графики на одной странице.
   Фильтр: неделя (по дням) / месяц (по дням) / весь челлендж (по неделям).
   ========================================================== */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import type { ISODate } from '../../db/types'
import { useSettings } from '../../lib/store'
import { addDaysISO, daysBetween, fmt, todayISO, weekStartISO } from '../../lib/dates'
import { dayRatio, logSet } from '../../lib/habits'
import { showWeight } from '../../lib/units'
import { money } from '../../lib/money'
import { BarChart, LineChart } from '../../components/charts'
import { Header, Segmented } from '../../components/ui'
import { Wheel } from '../goals/Spheres'

type Range = 'week' | 'month' | 'all'

/** Корзины для графиков: дни или недели. */
function buckets(range: Range, start: ISODate, end: ISODate) {
  const today = todayISO()
  if (range === 'week') return Array.from({ length: 7 }, (_, i) => { const d = addDaysISO(today, i - 6); return { from: d, to: d } })
  if (range === 'month') return Array.from({ length: 30 }, (_, i) => { const d = addDaysISO(today, i - 29); return { from: d, to: d } })
  const last = today < end ? today : end
  const n = Math.max(1, Math.ceil((daysBetween(weekStartISO(start), last) + 1) / 7))
  return Array.from({ length: n }, (_, i) => { const f = addDaysISO(weekStartISO(start), i * 7); return { from: f, to: addDaysISO(f, 6) } })
}

export function StatsScreen() {
  const { t } = useTranslation()
  const s = useSettings()
  const [range, setRange] = useState<Range>('week')
  const data = useLiveQuery(async () => {
    const [weights, sessions, mocks, workouts, habits, logs, checkins, spheres, exams, txs] = await Promise.all([
      db.weights.orderBy('date').toArray(), db.focusSessions.toArray(), db.mockTests.orderBy('date').toArray(),
      db.workouts.toArray(), db.habits.toArray(), db.habitLogs.toArray(), db.checkins.toArray(),
      db.spheres.orderBy('order').toArray(), db.exams.toArray().then((a) => a.sort((x, y) => (x.id < y.id ? 1 : -1))), db.transactions.toArray(),
    ])
    return { weights, sessions, mocks, workouts, habits, done: logSet(logs), checkins, spheres, exams, txs }
  }, [])
  if (!data) return <div className="screen" />

  const bs = buckets(range, s.challengeStart, s.challengeEnd)
  const from = bs[0].from
  const inB = (d: string, b: { from: string; to: string }) => d >= b.from && d <= b.to
  const label = (b: { from: string }) => fmt(b.from, s.lang, range === 'week' ? 'EEEEEE' : 'd.MM')
  const labels = bs.map(label)
  const r1 = (n: number) => Math.round(n * 10) / 10

  const weights = data.weights.filter((w) => w.date >= from)
  const study = bs.map((b) => r1(data.sessions.filter((x) => inB(x.date, b)).reduce((a, x) => a + x.minutes, 0) / 60))
  const workouts = bs.map((b) => data.workouts.filter((x) => inB(x.date, b)).length)
  const habitPct = bs.map((b) => {
    const rs: number[] = []
    for (let d = b.from; d <= b.to && d <= todayISO(); d = addDaysISO(d, 1)) { const r = dayRatio(data.habits, data.done, d); if (r !== null) rs.push(r) }
    return rs.length ? Math.round((rs.reduce((a, x) => a + x, 0) / rs.length) * 100) : null
  })
  const avg = (vals: number[]) => (vals.length ? r1(vals.reduce((a, x) => a + x, 0) / vals.length) : null)
  const mood = bs.map((b) => avg(data.checkins.filter((c) => inB(c.date, b)).map((c) => c.mood)))
  const energy = bs.map((b) => avg(data.checkins.filter((c) => inB(c.date, b)).map((c) => c.energy)))
  const spend = bs.map((b) => data.txs.filter((x) => x.type === 'expense' && inB(x.date, b)).reduce((a, x) => a + x.amount, 0))

  const Empty = () => <div className="dim small" style={{ padding: '18px 0', textAlign: 'center' }}>{t('stats.noData')}</div>
  const has = (arr: (number | null)[]) => arr.some((v) => v !== null && v !== 0)

  return (
    <div className="screen">
      <Header title={t('stats.title')} back />
      <Segmented<Range> value={range} onChange={setRange} options={(['week', 'month', 'all'] as Range[]).map((v) => ({ value: v, label: t(`stats.${v}`) }))} />

      <div className="section-title">{t('stats.weight')}, {t(`units.${s.weightUnit}`)}</div>
      <div className="card">
        {weights.length > 1 ? <LineChart labels={weights.map((w) => fmt(w.date, s.lang, 'd.MM'))} series={[{ values: weights.map((w) => showWeight(w.value, s)) }]} /> : <Empty />}
      </div>

      <div className="section-title">{t('stats.study')}, {t('stats.hoursShort')}</div>
      <div className="card">{has(study) ? <BarChart labels={labels} values={study} color="#3DA9FC" /> : <Empty />}</div>

      <div className="section-title">{t('stats.mocks')}</div>
      <div className="stack">
        {data.exams.map((e) => {
          const m = data.mocks.filter((x) => x.examId === e.id)
          return (
            <div key={e.id} className="card">
              <div className="muted small" style={{ marginBottom: 6 }}>{e.name} · {t('exams.target')} {e.target}</div>
              {m.length ? <LineChart labels={m.map((x) => fmt(x.date, s.lang, 'd.MM'))}
                series={[{ values: m.map((x) => x.total) }, { values: m.map(() => e.target), color: '#3DA9FC', dashed: true }]} /> : <Empty />}
            </div>
          )
        })}
      </div>

      <div className="section-title">{t('stats.workouts')}</div>
      <div className="card">{has(workouts) ? <BarChart labels={labels} values={workouts} /> : <Empty />}</div>

      <div className="section-title">{t('stats.habits')}</div>
      <div className="card">{has(habitPct) ? <LineChart labels={labels} min={0} max={100} series={[{ values: habitPct }]} /> : <Empty />}</div>

      <div className="section-title">{t('stats.moodEnergy')}</div>
      <div className="card">
        {has(mood) ? (
          <>
            <LineChart labels={labels} min={1} max={5} series={[{ values: mood }, { values: energy, color: '#3DA9FC' }]} />
            <div className="row small" style={{ justifyContent: 'center', gap: 16, marginTop: 6 }}>
              <span className="pink">● {t('reflection.mood')}</span><span className="blue">● {t('reflection.energy')}</span>
            </div>
          </>
        ) : <Empty />}
      </div>

      {s.currency && (
        <>
          <div className="section-title">{t('stats.spending')}, {s.currency}</div>
          <div className="card">{has(spend) ? <BarChart labels={labels} values={spend} color="#FFB547" /> : <Empty />}</div>
          {has(spend) && <div className="dim small" style={{ textAlign: 'right', margin: '6px 4px' }}>Σ {money(spend.reduce((a, x) => a + x, 0), s.currency, s.lang)}</div>}
        </>
      )}

      <div className="section-title">{t('stats.wheel')}</div>
      <div className="card"><Wheel spheres={data.spheres} /></div>
    </div>
  )
}
