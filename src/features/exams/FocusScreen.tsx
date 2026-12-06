/* ==========================================================
   Экран фокус-сессии (Помодоро).
   До старта: выбор экзамена и темы. Во время: неоновое кольцо обратного отсчёта.
   ?block=<id> — сессия привязывается к блоку плана дня (этап 5).
   ========================================================== */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import type { ExamId } from '../../db/types'
import { useSettings } from '../../lib/store'
import { Header } from '../../components/ui'
import { Icon } from '../../components/Icon'
import {
  advance, anotherRound, chime, pauseTimer, phaseLength, remaining, resumeTimer, skipBreak, startTimer, stopTimer, useFocusTimer,
} from './focusTimer'

const mmss = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`

export function FocusScreen() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const s = useSettings()
  const [params] = useSearchParams()
  const { state, loaded } = useFocusTimer()
  const exams = useLiveQuery(() => db.exams.toArray().then((a) => a.sort((x, y) => (x.id < y.id ? 1 : -1))), []) ?? []
  const topics = useLiveQuery(() => db.topics.orderBy('order').toArray(), []) ?? []
  const block = useLiveQuery(() => (params.get('block') ? db.planBlocks.get(params.get('block')!) : undefined), [params])
  const [examId, setExamId] = useState<ExamId>((params.get('exam') as ExamId) || 'sat')
  const [topicId, setTopicId] = useState<string | undefined>()
  const wakeLock = useRef<{ release: () => Promise<void> } | null>(null)

  useEffect(() => { if (block?.examId) setExamId(block.examId) }, [block])

  // Проверяем окончание фазы (в том числе после возвращения в приложение).
  useEffect(() => {
    if (state?.running && remaining(state) <= 0) {
      advance(state).then((changed) => changed && document.visibilityState === 'visible' && chime())
    }
  })

  // Экран не гаснет, пока идёт таймер (iOS 16.4+).
  useEffect(() => {
    const nav2 = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
    if (state?.running && !wakeLock.current && nav2.wakeLock) {
      nav2.wakeLock.request('screen').then((l) => { wakeLock.current = l }).catch(() => {})
    }
    if (!state?.running && wakeLock.current) { wakeLock.current.release(); wakeLock.current = null }
  }, [state?.running])
  useEffect(() => () => { wakeLock.current?.release() }, [])

  if (!loaded) return <div className="screen" />
  const exam = exams.find((e) => e.id === (state?.examId ?? examId))
  const topic = topics.find((x) => x.id === (state?.topicId ?? topicId))
  const examTopics = topics.filter((x) => x.examId === examId)
  const sections = [...new Set(examTopics.map((x) => x.section))]

  /* ---------- Выбор перед стартом ---------- */
  if (!state) {
    return (
      <div className="screen">
        <Header title={t('exams.focus')} back />
        {block && <div className="card tight neon" style={{ marginBottom: 14 }}>📌 {block.title}</div>}
        <div className="field">
          <label>{t('exams.chooseExam')}</label>
          <div className="row">
            {exams.map((e) => (
              <button key={e.id} className={'chip grow' + (examId === e.id ? ' active' : '')} style={{ justifyContent: 'center', minHeight: 48, fontSize: 16 }}
                onClick={() => { setExamId(e.id); setTopicId(undefined) }}>{e.name}</button>
            ))}
          </div>
        </div>
        <div className="field" style={{ marginTop: 16 }}>
          <label>{t('exams.chooseTopic')}</label>
          <div className="chips">
            <button className={'chip' + (!topicId ? ' active' : '')} onClick={() => setTopicId(undefined)}>{t('exams.anyTopic')}</button>
          </div>
          {sections.map((sec) => (
            <div key={sec}>
              <div className="dim small" style={{ margin: '10px 4px 6px' }}>{sec}</div>
              <div className="chips">
                {examTopics.filter((x) => x.section === sec).map((x) => (
                  <button key={x.id} className={'chip' + (topicId === x.id ? ' active' : '')} onClick={() => setTopicId(x.id)}>{x.name}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <button className="btn primary block" style={{ marginTop: 24, minHeight: 56, fontSize: 18 }}
          onClick={() => startTimer({ workMin: s.pomodoroWork, breakMin: s.pomodoroBreak, examId, topicId, planBlockId: block?.id })}>
          <Icon name="play" /> {t('exams.focusStart')} · {s.pomodoroWork}/{s.pomodoroBreak}
        </button>
        <div className="dim small" style={{ textAlign: 'center', marginTop: 12, lineHeight: 1.45 }}>{t('exams.timerHint')}</div>
      </div>
    )
  }

  /* ---------- Таймер ---------- */
  const left = remaining(state)
  const total = phaseLength(state)
  const isBreak = state.phase === 'break'
  const finished = state.phase === 'workDone' || state.phase === 'breakDone'
  const R = 120
  const C = 2 * Math.PI * R
  const progress = finished ? 1 : 1 - left / total
  const color = isBreak ? '#3DA9FC' : '#FF2D78'

  return (
    <div className="screen" style={{ textAlign: 'center' }}>
      <Header title={t('exams.focus')} back />
      <div className={isBreak ? 'blue' : 'pink'} style={{ fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', fontSize: 14 }}>
        {finished ? t('exams.breakDone') : isBreak ? t('exams.break') : t('exams.work')}
      </div>
      <div className="muted" style={{ marginTop: 4 }}>{exam?.name}{topic ? ` · ${topic.name}` : ''}</div>

      <div style={{ position: 'relative', width: 280, height: 280, margin: '24px auto' }}>
        <svg width="280" height="280" viewBox="0 0 280 280">
          <circle cx="140" cy="140" r={R} fill="none" stroke="#1B1B21" strokeWidth="10" />
          <circle cx="140" cy="140" r={R} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - progress)} transform="rotate(-90 140 140)"
            style={{ filter: `drop-shadow(0 0 8px ${color})`, transition: 'stroke-dashoffset 1s linear' }} />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="big-num" style={{ fontSize: 64, color: '#fff', textShadow: `0 0 18px ${color}` }}>{finished ? '✓' : mmss(left)}</div>
        </div>
      </div>

      {state.lastMinutes && (isBreak || state.phase === 'breakDone') && (
        <div className="neon-text" style={{ fontWeight: 700, marginBottom: 14 }}>{t('exams.workDone', { m: state.lastMinutes })}</div>
      )}

      {!finished && (
        <div className="row" style={{ justifyContent: 'center' }}>
          {state.running
            ? <button className="btn" style={{ minWidth: 130 }} onClick={() => pauseTimer(state)}><Icon name="pause" /> {t('exams.pause')}</button>
            : <button className="btn primary" style={{ minWidth: 130 }} onClick={() => resumeTimer(state)}><Icon name="play" /> {t('exams.resume')}</button>}
          {isBreak
            ? <button className="btn" onClick={() => skipBreak(state)}>{t('exams.skipBreak')}</button>
            : <button className="btn danger" onClick={async () => { await stopTimer(state); nav(-1) }}>{t('exams.stop')}</button>}
        </div>
      )}
      {finished && (
        <div className="stack">
          <button className="btn primary block" style={{ minHeight: 54 }} onClick={() => anotherRound(state)}><Icon name="play" /> {t('exams.another')}</button>
          <button className="btn block" onClick={async () => { await stopTimer(state); nav('/track/exams') }}>{t('exams.finish')}</button>
        </div>
      )}
    </div>
  )
}
