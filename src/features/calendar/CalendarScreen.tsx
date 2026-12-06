/* ==========================================================
   Календарь: месяц и неделя. Тап на день → всё за день.
   В ячейках: точки по цвету сферы/проекта, часы учёбы (📚),
   полосы периодов и программ, неоновые экзамены и фиксация версии.
   ========================================================== */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { addMonths, endOfMonth, format, startOfMonth } from 'date-fns'
import { useSettings } from '../../lib/store'
import { addDaysISO, dfLocale, fmt, fromISO, todayISO, toISO, weekStartISO } from '../../lib/dates'
import { fmtMinutes } from '../../lib/hours'
import { Header, Segmented } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { dayInfo, useCalendarData, type CalData } from './calendarData'
import { EventSheet } from './EventSheet'

type View = 'month' | 'week'
const WEEK = [1, 2, 3, 4, 5, 6, 0]

/** Короткая запись часов для ячейки: 1:25 */
const hm = (min: number) => `${Math.floor(min / 60)}:${String(Math.round(min % 60)).padStart(2, '0')}`

export function CalendarScreen() {
  const { t } = useTranslation()
  const s = useSettings()
  const data = useCalendarData()
  const [view, setView] = useState<View>('month')
  const [anchor, setAnchor] = useState(todayISO())
  const [addOpen, setAddOpen] = useState(false)

  const shift = (d: number) => setAnchor(view === 'month' ? toISO(addMonths(fromISO(anchor), d)) : addDaysISO(anchor, d * 7))
  const title = view === 'month'
    ? format(fromISO(anchor), 'LLLL yyyy', { locale: dfLocale(s.lang) })
    : `${fmt(weekStartISO(anchor), s.lang, 'd MMM')} – ${fmt(addDaysISO(weekStartISO(anchor), 6), s.lang, 'd MMM')}`

  return (
    <div className="screen">
      <Header title={t('tabs.calendar')} right={
        <button className="icon-btn pink" onClick={() => setAddOpen(true)} aria-label={t('calendar.addEvent')}><Icon name="plus" size={26} /></button>
      } />
      <Segmented<View> value={view} onChange={setView} options={[{ value: 'month', label: t('calendar.month') }, { value: 'week', label: t('calendar.week') }]} />
      <div className="spread" style={{ margin: '12px 0 8px' }}>
        <button className="icon-btn" onClick={() => shift(-1)} aria-label="prev"><Icon name="back" /></button>
        <button style={{ fontWeight: 700, fontSize: 17, minHeight: 44 }} onClick={() => setAnchor(todayISO())}>
          {title.charAt(0).toUpperCase() + title.slice(1)}
        </button>
        <button className="icon-btn" onClick={() => shift(1)} aria-label="next"><Icon name="chevron" /></button>
      </div>
      {data && (view === 'month' ? <MonthGrid data={data} anchor={anchor} /> : <WeekList data={data} anchor={anchor} />)}
      <EventSheet open={addOpen} date={anchor} onClose={() => setAddOpen(false)} />
    </div>
  )
}

function MonthGrid({ data, anchor }: { data: CalData; anchor: string }) {
  const { t } = useTranslation()
  const s = useSettings()
  const nav = useNavigate()
  const wd = t('weekdaysShort', { returnObjects: true }) as string[]
  const first = toISO(startOfMonth(fromISO(anchor)))
  const last = toISO(endOfMonth(fromISO(anchor)))
  const gridStart = weekStartISO(first)
  const weeks = Math.ceil((Math.round((fromISO(last).getTime() - fromISO(gridStart).getTime()) / 86400000) + 1) / 7)
  const today = todayISO()

  return (
    <div>
      <div className="cal-head">{WEEK.map((d) => <div key={d}>{wd[d]}</div>)}</div>
      <div className="cal-grid">
        {Array.from({ length: weeks * 7 }, (_, i) => {
          const d = addDaysISO(gridStart, i)
          const info = dayInfo(data, d)
          const inMonth = d >= first && d <= last
          const special = info.exams.length > 0 || d === s.challengeEnd
          const col = i % 7
          return (
            <button key={d} className={'cal-cell' + (inMonth ? '' : ' out') + (d === today ? ' today' : '') + (special ? ' special' : '')}
              onClick={() => nav(`/day/${d}`)}>
              <span className="num">{fromISO(d).getDate()}</span>
              {special && <span className="tag">{info.exams.length ? info.exams.map((e) => e.name).join('·') : '🔒'}</span>}
              {info.ranges.slice(0, 2).map((r) => (
                <span key={r.id} className="range" style={{
                  background: r.color,
                  borderTopLeftRadius: d === r.start || col === 0 ? 4 : 0, borderBottomLeftRadius: d === r.start || col === 0 ? 4 : 0,
                  borderTopRightRadius: d === r.end || col === 6 ? 4 : 0, borderBottomRightRadius: d === r.end || col === 6 ? 4 : 0,
                  marginLeft: d === r.start || col === 0 ? 2 : -1, marginRight: d === r.end || col === 6 ? 2 : -1,
                }}>{(d === r.start || col === 0) ? r.title : ' '}</span>
              ))}
              <span className="dots">{info.dots.map((c, k) => <i key={k} style={{ background: c }} />)}</span>
              {info.studyMin > 0 && <span className="study">📚{hm(info.studyMin)}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function WeekList({ data, anchor }: { data: CalData; anchor: string }) {
  const { t } = useTranslation()
  const s = useSettings()
  const nav = useNavigate()
  const start = weekStartISO(anchor)
  const today = todayISO()
  const tf = t as unknown as Parameters<typeof fmtMinutes>[1]
  return (
    <div className="stack">
      {Array.from({ length: 7 }, (_, i) => {
        const d = addDaysISO(start, i)
        const info = dayInfo(data, d)
        const items = [
          ...info.exams.map((e) => ({ k: 'x' + e.id, c: '#FF2D78', text: `🎯 ${e.name}`, neon: true })),
          ...(d === s.challengeEnd ? [{ k: 'fin', c: '#FF2D78', text: `🔒 ${t('calendar.finale')}`, neon: true }] : []),
          ...info.ranges.map((r) => ({ k: 'r' + r.id, c: r.color, text: `▬ ${r.title}`, neon: false })),
          ...info.events.map((e) => ({ k: 'e' + e.id, c: data.spheres.find((x) => x.id === e.sphereId)?.color ?? '#9A9AA5', text: `${e.time ? e.time + ' ' : ''}${e.title}`, neon: false })),
          ...info.deadlines.map((x) => ({ k: 'd' + x.id, c: x.color, text: `⏳ ${x.title}`, neon: false })),
          ...info.milestones.map((m) => ({ k: 'm' + m.id, c: m.color, text: `${m.done ? '◆' : '◇'} ${m.title}`, neon: false })),
          ...info.tasks.map((x) => ({ k: 't' + x.id, c: '#9A9AA5', text: `${x.done ? '✓' : '○'} ${x.title}`, neon: false })),
          ...info.workouts.map((w) => ({ k: 'w' + w.id, c: '#3DDC97', text: `🏃‍♀️ ${w.type} · ${w.duration}′`, neon: false })),
        ]
        return (
          <button key={d} className={'card tight' + (d === today ? ' neon' : '')} style={{ textAlign: 'left', width: '100%' }} onClick={() => nav(`/day/${d}`)}>
            <div className="spread">
              <span style={{ fontWeight: 700 }} className={d === today ? 'pink' : ''}>{fmt(d, s.lang, 'EEEE, d MMM')}</span>
              {info.studyMin > 0 && <span className="blue small" style={{ fontWeight: 700 }}>📚 {fmtMinutes(info.studyMin, tf)}</span>}
            </div>
            {items.length === 0 ? <div className="dim small" style={{ marginTop: 4 }}>—</div> : (
              <div className="stack" style={{ gap: 4, marginTop: 6 }}>
                {items.map((it) => (
                  <div key={it.k} className={'small row' + (it.neon ? ' neon-text' : '')} style={{ gap: 8 }}>
                    <span style={{ width: 3, alignSelf: 'stretch', borderRadius: 2, background: it.c }} />
                    <span>{it.text}</span>
                  </div>
                ))}
              </div>
            )}
          </button>
        )
      })}
    </div>
  )
}
