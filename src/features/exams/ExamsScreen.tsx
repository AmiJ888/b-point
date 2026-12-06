/* ==========================================================
   «Экзамены» (вкладка Трекинга):
   фокус-сессия → часы подготовки → выбранный экзамен (SAT / IELTS):
   баллы, цель часов в неделю, темы со статусами, пробники, часы по разделам.
   ========================================================== */
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../../db/db'
import type { Exam, ExamId, MockTest, Topic, TopicStatus } from '../../db/types'
import { useSettings } from '../../lib/store'
import { daysBetween, fmt, todayISO, weekStartISO } from '../../lib/dates'
import { fmtMinutes, hoursStats, sumMin } from '../../lib/hours'
import { num } from '../../lib/units'
import { LineChart } from '../../components/charts'
import { ProgressBar, Segmented, Sheet } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { MOCK_SECTIONS, totalScore } from './ielts'

/** Цвета статусов тем: серый → голубой → янтарный → розовый неон. */
export const STATUS_COLORS = ['#7A7A86', '#3DA9FC', '#FFB547', '#FF2D78']

export function ExamsScreen() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const s = useSettings()
  const today = todayISO()
  const exams = useLiveQuery(() => db.exams.toArray().then((a) => a.sort((x, y) => (x.id < y.id ? 1 : -1))), []) ?? []
  const sessions = useLiveQuery(() => db.focusSessions.toArray(), []) ?? []
  const [examId, setExamId] = useState<ExamId>('sat')

  // «Фокус» с главного экрана → сразу экран таймера.
  useEffect(() => {
    if (params.get('focus')) { setParams({}, { replace: true }); nav('/focus') }
  }, [params, setParams, nav])

  const st = hoursStats(sessions, today)
  const exam = exams.find((e) => e.id === examId)
  const tf = t as unknown as Parameters<typeof fmtMinutes>[1]

  return (
    <div>
      <button className="card neon row" style={{ width: '100%', textAlign: 'left' }} onClick={() => nav('/focus')}>
        <span className="pink" style={{ width: 48, height: 48, borderRadius: 24, background: 'var(--pink-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="play" size={26} />
        </span>
        <span className="grow">
          <div style={{ fontWeight: 700, fontSize: 17 }}>{t('exams.focus')}</div>
          <div className="muted small">{s.pomodoroWork} / {s.pomodoroBreak} {t('exams.m', { m: '' }).trim()}</div>
        </span>
        <Icon name="chevron" className="chev" />
      </button>

      <div className="row" style={{ marginTop: 12 }}>
        {([['hoursToday', st.today], ['hoursWeek', st.week], ['hoursTotal', st.total]] as const).map(([k, v]) => (
          <div key={k} className="card tight grow" style={{ textAlign: 'center' }}>
            <div className="muted small">{t(`exams.${k}`)}</div>
            <div style={{ fontWeight: 800, fontSize: 17, marginTop: 4 }}>{fmtMinutes(v, tf)}</div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 16 }}>
        <Segmented<ExamId> value={examId} onChange={setExamId} options={exams.map((e) => ({ value: e.id, label: e.name }))} />
      </div>
      {exam && <ExamDetail key={exam.id} exam={exam} />}
    </div>
  )
}

function ExamDetail({ exam }: { exam: Exam }) {
  const { t } = useTranslation()
  const s = useSettings()
  const today = todayISO()
  const topics = useLiveQuery(() => db.topics.where('examId').equals(exam.id).sortBy('order'), [exam.id]) ?? []
  const sessions = useLiveQuery(() => db.focusSessions.where('examId').equals(exam.id).toArray(), [exam.id]) ?? []
  const mocks = useLiveQuery(() => db.mockTests.where('examId').equals(exam.id).sortBy('date'), [exam.id]) ?? []
  const [topicEdit, setTopicEdit] = useState<Partial<Topic> | null>(null)
  const [mockEdit, setMockEdit] = useState<MockTest | null | undefined>(undefined)
  const [examOpen, setExamOpen] = useState(false)
  const statuses = t('exams.status', { returnObjects: true }) as string[]
  const tf = t as unknown as Parameters<typeof fmtMinutes>[1]

  const daysLeft = daysBetween(today, exam.date)
  const weekMin = sumMin(sessions.filter((x) => x.date >= weekStartISO(today)))
  const sections = [...new Set(topics.map((x) => x.section))]
  const confident = topics.filter((x) => x.status === 3).length
  const latest = mocks[mocks.length - 1]

  // Часы по разделам
  const bySection = sections.map((sec) => {
    const ids = new Set(topics.filter((x) => x.section === sec).map((x) => x.id))
    return [sec, sumMin(sessions.filter((x) => x.topicId && ids.has(x.topicId)))] as const
  })
  const maxSec = Math.max(1, ...bySection.map((x) => x[1]))

  const cycle = (tp: Topic) => db.topics.update(tp.id, { status: ((tp.status + 1) % 4) as TopicStatus })

  return (
    <div style={{ marginTop: 12 }}>
      {/* Карточка экзамена */}
      <button className="card" style={{ width: '100%', textAlign: 'left' }} onClick={() => setExamOpen(true)}>
        <div className="spread">
          <div>
            <div className="muted small">{fmt(exam.date, s.lang, 'd MMMM yyyy')}</div>
            <div className="blue small">{daysLeft > 0 ? t('exams.daysLeft', { count: daysLeft }) : ''}</div>
          </div>
          <Icon name="edit" size={18} className="dim" />
        </div>
        <div className="row" style={{ marginTop: 12, alignItems: 'flex-end' }}>
          <div className="grow">
            <div className="muted small">{t('exams.current')}</div>
            <div className="big-num neon-text" style={{ fontSize: 44 }}>{exam.current ?? '—'}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="muted small">{t('exams.target')}</div>
            <div style={{ fontSize: 28, fontWeight: 800 }}>{exam.target}</div>
          </div>
        </div>
        {exam.current !== undefined && <div style={{ marginTop: 10 }}><ProgressBar value={scoreProgress(exam)} /></div>}
        <div className="spread small" style={{ marginTop: 14, marginBottom: 6 }}>
          <span className="muted">{t('exams.weeklyGoal', { h: exam.weeklyHoursGoal })}</span>
          <span style={{ fontWeight: 700 }}>{fmtMinutes(weekMin, tf)}</span>
        </div>
        <ProgressBar value={weekMin / 60 / Math.max(1, exam.weeklyHoursGoal)} blue />
      </button>

      {/* Темы */}
      <div className="spread">
        <div className="section-title">{t('exams.topics')}</div>
        <span className="muted small">{t('exams.progress', { done: confident, total: topics.length })}</span>
      </div>
      <div className="row small" style={{ flexWrap: 'wrap', gap: 10, margin: '0 4px 10px' }}>
        {statuses.map((x, i) => <span key={i} className="row" style={{ gap: 5 }}><span className="dot" style={{ background: STATUS_COLORS[i] }} />{x}</span>)}
      </div>
      <div className="stack">
        {sections.map((sec) => (
          <div key={sec} className="list">
            <div className="list-row" style={{ minHeight: 40, fontWeight: 700 }}>
              <span className="grow">{sec}</span>
              <button className="icon-btn pink" onClick={() => setTopicEdit({ examId: exam.id, section: sec })} aria-label={t('exams.addTopic')}><Icon name="plus" size={20} /></button>
            </div>
            {topics.filter((x) => x.section === sec).map((tp) => (
              <div key={tp.id} className="list-row">
                <button className="topic-status" onClick={() => cycle(tp)} style={{ color: STATUS_COLORS[tp.status], borderColor: STATUS_COLORS[tp.status] }}
                  aria-label={statuses[tp.status]}>
                  <span className="dot" style={{ background: STATUS_COLORS[tp.status], boxShadow: tp.status === 3 ? 'var(--glow-sm)' : undefined }} />
                  {statuses[tp.status]}
                </button>
                <button className="grow" style={{ textAlign: 'left', minHeight: 44 }} onClick={() => setTopicEdit(tp)}>{tp.name}</button>
              </div>
            ))}
          </div>
        ))}
        <button className="btn ghost" style={{ alignSelf: 'flex-start' }} onClick={() => setTopicEdit({ examId: exam.id, section: '' })}>
          <Icon name="plus" size={18} /> {t('exams.addTopic')}
        </button>
      </div>

      {/* Пробники */}
      <div className="spread">
        <div className="section-title">{t('exams.mocks')}</div>
        <button className="icon-btn pink" onClick={() => setMockEdit(null)} aria-label={t('exams.addMock')}><Icon name="plus" size={22} /></button>
      </div>
      {mocks.length === 0 ? <div className="card empty">{t('exams.noMocks')}</div> : (
        <>
          {mocks.length > 0 && (
            <div className="card" style={{ marginBottom: 10 }}>
              <div className="muted small" style={{ marginBottom: 8 }}>{t('exams.mockChart')}</div>
              <LineChart labels={mocks.map((m) => fmt(m.date, s.lang, 'd.MM'))}
                series={[
                  { values: mocks.map((m) => m.total) },
                  { values: mocks.map(() => exam.target), color: '#3DA9FC', dashed: true },
                ]} />
            </div>
          )}
          <div className="list">
            {[...mocks].reverse().map((m) => (
              <button key={m.id} className="list-row" onClick={() => setMockEdit(m)}>
                <span className="grow">
                  <div style={{ fontWeight: 600 }}>{fmt(m.date, s.lang, 'd MMMM')}</div>
                  <div className="muted small">{Object.entries(m.sections).map(([k, v]) => `${k} ${v}`).join(' · ')}</div>
                </span>
                <span className={m === latest ? 'neon-text' : ''} style={{ fontWeight: 800, fontSize: 20 }}>{m.total}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {/* Часы по разделам */}
      {sessions.length > 0 && (
        <>
          <div className="section-title">{t('exams.bySection')}</div>
          <div className="card stack" style={{ gap: 12 }}>
            {bySection.map(([sec, min]) => (
              <div key={sec}>
                <div className="spread small" style={{ marginBottom: 5 }}><span>{sec}</span><b>{fmtMinutes(min, tf)}</b></div>
                <ProgressBar value={min / maxSec} />
              </div>
            ))}
          </div>
        </>
      )}

      <TopicSheet topic={topicEdit} sections={sections} onClose={() => setTopicEdit(null)} />
      <MockSheet open={mockEdit !== undefined} mock={mockEdit ?? undefined} exam={exam} onClose={() => setMockEdit(undefined)} />
      <ExamSheet open={examOpen} exam={exam} onClose={() => setExamOpen(false)} />
    </div>
  )
}

/** Насколько текущий балл приблизился к цели (от минимума шкалы). */
function scoreProgress(e: Exam) {
  const lo = e.id === 'sat' ? 400 : 0
  return ((e.current ?? lo) - lo) / (e.target - lo)
}

function TopicSheet({ topic, sections, onClose }: { topic: Partial<Topic> | null; sections: string[]; onClose: () => void }) {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const [section, setSection] = useState('')
  useEffect(() => { if (topic) { setName(topic.name ?? ''); setSection(topic.section ?? '') } }, [topic])
  if (!topic) return null
  const isNew = !topic.id

  async function save() {
    if (!name.trim() || !section.trim()) return
    if (isNew) await db.topics.add({ id: uid(), examId: topic!.examId!, section: section.trim(), name: name.trim(), status: 0, order: Date.now() })
    else await db.topics.update(topic!.id!, { name: name.trim(), section: section.trim() })
    onClose()
  }
  async function remove() {
    if (!isNew && confirm(t('exams.deleteTopic'))) { await db.topics.delete(topic!.id!); onClose() }
  }

  return (
    <Sheet open onClose={onClose} title={isNew ? t('exams.addTopic') : t('common.edit')}>
      <div className="stack">
        <div className="field"><label>{t('exams.topicName')}</label><input value={name} onChange={(e) => setName(e.target.value)} autoFocus={isNew} /></div>
        <div className="field">
          <label>{t('exams.section')}</label>
          <input value={section} onChange={(e) => setSection(e.target.value)} />
          <div className="chips">{sections.map((x) => <button key={x} className={'chip' + (x === section ? ' active' : '')} onClick={() => setSection(x)}>{x}</button>)}</div>
        </div>
        <button className="btn primary block" disabled={!name.trim() || !section.trim()} onClick={save}>{t('common.save')}</button>
        {!isNew && <button className="btn danger block" onClick={remove}>{t('common.delete')}</button>}
      </div>
    </Sheet>
  )
}

function MockSheet({ open, mock, exam, onClose }: { open: boolean; mock?: MockTest; exam: Exam; onClose: () => void }) {
  const { t } = useTranslation()
  const secs = MOCK_SECTIONS[exam.id]
  const [date, setDate] = useState(todayISO())
  const [vals, setVals] = useState<Record<string, string>>({})
  useEffect(() => {
    if (!open) return
    setDate(mock?.date ?? todayISO())
    setVals(Object.fromEntries(Object.entries(mock?.sections ?? {}).map(([k, v]) => [k, String(v)])))
  }, [open, mock])

  const sections: Record<string, number> = {}
  secs.forEach((x) => { const n = num(vals[x.name] ?? ''); if (n !== undefined) sections[x.name] = Math.min(x.max, Math.max(x.min, n)) })
  const total = totalScore(exam.id, sections)
  const complete = Object.keys(sections).length === secs.length

  /** После изменения пробников — «текущий балл» = последний пробник. */
  async function syncCurrent() {
    const all = await db.mockTests.where('examId').equals(exam.id).sortBy('date')
    await db.exams.update(exam.id, { current: all.length ? all[all.length - 1].total : undefined })
  }
  async function save() {
    if (!complete) return
    if (mock) await db.mockTests.update(mock.id, { date, sections, total })
    else await db.mockTests.add({ id: uid(), date, examId: exam.id, sections, total })
    await syncCurrent()
    onClose()
  }
  async function remove() {
    if (mock && confirm(t('exams.deleteMock'))) { await db.mockTests.delete(mock.id); await syncCurrent(); onClose() }
  }

  return (
    <Sheet open={open} onClose={onClose} title={`${exam.name} · ${mock ? t('common.edit') : t('exams.addMock')}`}>
      <div className="stack">
        <div className="field"><label>{t('finance.date')}</label><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></div>
        <div className="vb-grid" style={{ gap: 12 }}>
          {secs.map((x) => (
            <div key={x.name} className="field">
              <label>{x.name} ({x.min}–{x.max})</label>
              <input inputMode="decimal" value={vals[x.name] ?? ''} onChange={(e) => setVals({ ...vals, [x.name]: e.target.value })} />
            </div>
          ))}
        </div>
        <div className="spread card tight"><span className="muted">{t('exams.total')}</span><span className="neon-text" style={{ fontSize: 28, fontWeight: 800 }}>{complete ? total : '—'}</span></div>
        <button className="btn primary block" disabled={!complete} onClick={save}>{t('common.save')}</button>
        {mock && <button className="btn danger block" onClick={remove}>{t('common.delete')}</button>}
      </div>
    </Sheet>
  )
}

function ExamSheet({ open, exam, onClose }: { open: boolean; exam: Exam; onClose: () => void }) {
  const { t } = useTranslation()
  const [f, setF] = useState({ date: exam.date, target: String(exam.target), weekly: String(exam.weeklyHoursGoal) })
  useEffect(() => { if (open) setF({ date: exam.date, target: String(exam.target), weekly: String(exam.weeklyHoursGoal) }) }, [open, exam])
  async function save() {
    await db.exams.update(exam.id, { date: f.date || exam.date, target: num(f.target) ?? exam.target, weeklyHoursGoal: num(f.weekly) ?? exam.weeklyHoursGoal })
    onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} title={`${exam.name} · ${t('exams.editExam')}`}>
      <div className="stack">
        <div className="field"><label>{t('settings.examDate', { exam: exam.name })}</label><input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
        <div className="row">
          <div className="field grow"><label>{t('exams.target')}</label><input inputMode="decimal" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })} /></div>
          <div className="field grow"><label>{t('exams.weeklyHours')}</label><input inputMode="decimal" value={f.weekly} onChange={(e) => setF({ ...f, weekly: e.target.value })} /></div>
        </div>
        <button className="btn primary block" onClick={save}>{t('common.save')}</button>
      </div>
    </Sheet>
  )
}
