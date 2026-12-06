/* ==========================================================
   Помодоро-таймер.
   Храним не «сколько тиков прошло», а МОМЕНТ старта фазы (startedAt)
   и сколько секунд уже набежало до паузы (elapsedBefore).
   Поэтому таймер правильно досчитывает, даже если приложение свернули
   или телефон заблокировали. Состояние живёт в IndexedDB (kv 'focusTimer').
   ========================================================== */
import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, kvSet, uid } from '../../db/db'
import type { ExamId } from '../../db/types'
import { toISO } from '../../lib/dates'

export type Phase = 'work' | 'break' | 'workDone' | 'breakDone'

export interface TimerState {
  phase: Phase
  running: boolean
  startedAt?: string // ISO: когда фаза (после паузы — продолжение) началась
  elapsedBefore: number // секунд набежало до последней паузы
  workMin: number
  breakMin: number
  workStart?: string // ISO: начало рабочей сессии (для записи)
  lastMinutes?: number // сколько минут записали в последний раз
  examId?: ExamId
  topicId?: string
  planBlockId?: string
}

const KEY = 'focusTimer'

export function phaseLength(s: TimerState) {
  return (s.phase === 'break' ? s.breakMin : s.workMin) * 60
}

export function elapsed(s: TimerState, now = Date.now()) {
  return s.elapsedBefore + (s.running && s.startedAt ? (now - new Date(s.startedAt).getTime()) / 1000 : 0)
}

export function remaining(s: TimerState, now = Date.now()) {
  return Math.max(0, phaseLength(s) - elapsed(s, now))
}

async function save(s: TimerState | null) {
  if (s) await kvSet(KEY, s)
  else await db.kv.delete(KEY)
}

/** Записать фокус-сессию в историю. */
async function record(s: TimerState, endMs: number, minutes: number) {
  if (minutes < 1) return
  const start = s.workStart ?? new Date(endMs - minutes * 60_000).toISOString()
  await db.focusSessions.add({
    id: uid(), date: toISO(new Date(start)), start, end: new Date(endMs).toISOString(),
    minutes: Math.round(minutes), examId: s.examId, topicId: s.topicId, planBlockId: s.planBlockId,
  })
}

export async function startTimer(opts: Pick<TimerState, 'workMin' | 'breakMin' | 'examId' | 'topicId' | 'planBlockId'>) {
  const now = new Date().toISOString()
  await save({ ...opts, phase: 'work', running: true, startedAt: now, workStart: now, elapsedBefore: 0 })
}

export async function pauseTimer(s: TimerState) {
  await save({ ...s, running: false, elapsedBefore: elapsed(s), startedAt: undefined })
}

export async function resumeTimer(s: TimerState) {
  await save({ ...s, running: true, startedAt: new Date().toISOString() })
}

/** Завершить досрочно: записываем фактически отработанные минуты. */
export async function stopTimer(s: TimerState) {
  if (s.phase === 'work') await record(s, Date.now(), Math.floor(elapsed(s) / 60))
  await save(null)
}

export async function skipBreak(s: TimerState) {
  await save({ ...s, phase: 'breakDone', running: false, elapsedBefore: 0, startedAt: undefined })
}

export async function anotherRound(s: TimerState) {
  await startTimer(s)
}

/**
 * Проверка: не закончилась ли фаза. Вызывается каждую секунду и при открытии
 * приложения. Возвращает true, если фаза сменилась (для звука/вибрации).
 */
export async function advance(s: TimerState): Promise<boolean> {
  if (!s.running || remaining(s) > 0) return false
  const phaseEndMs = new Date(s.startedAt!).getTime() + (phaseLength(s) - s.elapsedBefore) * 1000
  if (s.phase === 'work') {
    await record(s, phaseEndMs, s.workMin)
    // перерыв начинается ровно в момент окончания работы
    const next: TimerState = { ...s, phase: 'break', running: true, startedAt: new Date(phaseEndMs).toISOString(), elapsedBefore: 0, lastMinutes: s.workMin }
    if (remaining(next) > 0) { await save(next); return true }
    await save({ ...next, phase: 'breakDone', running: false, startedAt: undefined })
    return true
  }
  if (s.phase === 'break') {
    await save({ ...s, phase: 'breakDone', running: false, startedAt: undefined, elapsedBefore: 0 })
    return true
  }
  return false
}

/** Хук: текущее состояние таймера + перерисовка каждую секунду. */
export function useFocusTimer() {
  // undefined — ещё загружается, null — таймер не запущен
  const row = useLiveQuery(() => db.kv.get(KEY).then((r) => r ?? null), [])
  const state = (row?.value as TimerState | undefined) ?? null
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick((x) => x + 1), 1000)
    return () => clearInterval(id)
  }, [])
  return { state, loaded: row !== undefined }
}

/** Короткий сигнал при смене фазы (если приложение открыто). */
export function chime() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctx()
    ;[0, 0.18].forEach((t, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = i ? 1046 : 784
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t)
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.35)
      o.connect(g).connect(ctx.destination)
      o.start(ctx.currentTime + t)
      o.stop(ctx.currentTime + t + 0.4)
    })
  } catch { /* звук не критичен */ }
  navigator.vibrate?.([120, 80, 120])
}
