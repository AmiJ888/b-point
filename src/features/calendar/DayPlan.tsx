/* ==========================================================
   План дня «по часам» (6:00–24:00).
   • Тап по пустому месту — новый блок.
   • Удерживай блок ~0.3 с — и двигай пальцем; тяни за нижний край — растягивай.
   • Задачи без времени (сверху) — удерживай и перетаскивай на шкалу.
   • Справа голубой столбик — реальные фокус-сессии (что СДЕЛАНО).
   Шаг сетки — 15 минут.
   ========================================================== */
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../../db/db'
import type { FocusSession, ISODate, PlanBlock, Task } from '../../db/types'
import { todayISO } from '../../lib/dates'
import { fmtMinutes } from '../../lib/hours'
import { minToTime } from '../today/NowNext'
import { BlockSheet, KIND_SPHERE } from './BlockSheet'

const DAY_START = 6 * 60
const DAY_END = 24 * 60
const PX = 1.1 // пикселей на минуту
const SNAP = 15
const LONG_PRESS = 300

const y = (min: number) => (min - DAY_START) * PX
const snap = (m: number) => Math.round(m / SNAP) * SNAP
const clamp = (m: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, m))

type Drag =
  | { kind: 'move'; id: string; startY: number; start: number; end: number; cur: number }
  | { kind: 'resize'; id: string; startY: number; start: number; end: number; cur: number }
  | { kind: 'task'; task: Task; x: number; y: number }

export function DayPlan({ date, sessions }: { date: ISODate; sessions: FocusSession[] }) {
  const { t } = useTranslation()
  const blocks = useLiveQuery(() => db.planBlocks.where('date').equals(date).sortBy('start'), [date]) ?? []
  const tasks = useLiveQuery(() => db.tasks.where('date').equals(date).filter((x) => !x.done).toArray(), [date]) ?? []
  const spheres = useLiveQuery(() => db.spheres.toArray(), []) ?? []
  const [edit, setEdit] = useState<Partial<PlanBlock> | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const dragRef = useRef<Drag | null>(null)
  const pressTimer = useRef<number | undefined>(undefined)
  const pressStart = useRef<{ x: number; y: number } | null>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const moved = useRef(false)
  const tf = t as unknown as Parameters<typeof fmtMinutes>[1]

  const placed = new Set(blocks.map((b) => b.taskId).filter(Boolean))
  const unassigned = tasks.filter((x) => !placed.has(x.id))
  const color = (b: PlanBlock) => spheres.find((s) => s.id === (b.sphereId ?? KIND_SPHERE[b.kind]))?.color ?? '#9A9AA5'

  const setD = (d: Drag | null) => { dragRef.current = d; setDrag(d) }

  // Пока тянем — запрещаем прокрутку страницы (iOS).
  useEffect(() => {
    const block = (e: TouchEvent) => { if (dragRef.current) e.preventDefault() }
    document.addEventListener('touchmove', block, { passive: false })
    return () => document.removeEventListener('touchmove', block)
  }, [])

  // Сегодня — сразу прокручиваем к текущему времени.
  useEffect(() => {
    if (date !== todayISO() || !gridRef.current) return
    const n = new Date()
    const m = n.getHours() * 60 + n.getMinutes()
    if (m <= DAY_START + 120) return
    const top = gridRef.current.getBoundingClientRect().top + window.scrollY + y(m - 90)
    window.scrollTo({ top, behavior: 'smooth' })
  }, [date])

  /** Минута дня по координате пальца. */
  const minuteAt = (clientY: number) => {
    const r = gridRef.current!.getBoundingClientRect()
    return DAY_START + (clientY - r.top) / PX
  }

  // Глобальные обработчики движения/отпускания во время перетаскивания.
  useEffect(() => {
    function onMove(e: PointerEvent) {
      const d = dragRef.current
      if (!d) {
        // ещё ждём long-press: если палец сдвинулся — это прокрутка, отменяем
        if (pressStart.current && Math.hypot(e.clientX - pressStart.current.x, e.clientY - pressStart.current.y) > 8) {
          window.clearTimeout(pressTimer.current); pressStart.current = null
        }
        return
      }
      moved.current = true
      if (d.kind === 'task') setD({ ...d, x: e.clientX, y: e.clientY })
      else setD({ ...d, cur: e.clientY })
    }
    async function onUp(e: PointerEvent) {
      window.clearTimeout(pressTimer.current)
      pressStart.current = null
      const d = dragRef.current
      if (!d) return
      setD(null)
      if (d.kind === 'task') {
        const r = gridRef.current?.getBoundingClientRect()
        if (r && e.clientY >= r.top && e.clientY <= r.bottom) {
          const start = clamp(snap(minuteAt(e.clientY) - 30), DAY_START, DAY_END - 60)
          await db.planBlocks.add({
            id: uid(), date, start, end: start + 60, title: d.task.title, kind: d.task.projectId ? 'project' : 'other',
            sphereId: d.task.projectId ? 'sph-career' : d.task.sphereId, taskId: d.task.id,
          })
        }
        return
      }
      const delta = snap((d.cur - d.startY) / PX)
      if (d.kind === 'move') {
        const len = d.end - d.start
        const start = clamp(d.start + delta, DAY_START, DAY_END - len)
        await db.planBlocks.update(d.id, { start, end: start + len })
      } else {
        await db.planBlocks.update(d.id, { end: clamp(d.end + delta, d.start + SNAP, DAY_END) })
      }
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [date]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Запуск перетаскивания после удержания пальца. */
  function longPress(e: React.PointerEvent, start: () => Drag) {
    moved.current = false
    pressStart.current = { x: e.clientX, y: e.clientY }
    window.clearTimeout(pressTimer.current)
    pressTimer.current = window.setTimeout(() => {
      pressStart.current = null
      navigator.vibrate?.(15)
      setD(start())
    }, LONG_PRESS)
  }

  /** Текущее (с учётом перетаскивания) положение блока. */
  function view(b: PlanBlock) {
    const d = drag
    if (d && d.kind !== 'task' && d.id === b.id) {
      const delta = snap((d.cur - d.startY) / PX)
      if (d.kind === 'move') { const len = b.end - b.start; const s = clamp(b.start + delta, DAY_START, DAY_END - len); return [s, s + len] }
      return [b.start, clamp(b.end + delta, b.start + SNAP, DAY_END)]
    }
    return [b.start, b.end]
  }

  const plannedStudy = blocks.filter((b) => b.kind === 'study').reduce((a, b) => a + (b.end - b.start), 0)
  const doneStudy = sessions.reduce((a, s) => a + s.minutes, 0)
  const now = new Date()
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const hours = Array.from({ length: (DAY_END - DAY_START) / 60 + 1 }, (_, i) => DAY_START + i * 60)

  return (
    <div>
      {(plannedStudy > 0 || doneStudy > 0) && (
        <div className="card tight" style={{ marginBottom: 10 }}>
          <div className="small" style={{ fontWeight: 600 }}>
            {t('plan.plannedVsDone', { planned: fmtMinutes(plannedStudy, tf), done: fmtMinutes(doneStudy, tf) })}
          </div>
          {plannedStudy > 0 && <div className="progress blue" style={{ marginTop: 8 }}><div style={{ width: `${Math.min(100, (doneStudy / plannedStudy) * 100)}%` }} /></div>}
        </div>
      )}

      {unassigned.length > 0 && (
        <>
          <div className="muted small" style={{ margin: '4px 4px 6px' }}>{t('plan.unassigned')}</div>
          <div className="chips" style={{ marginBottom: 10 }}>
            {unassigned.map((x) => (
              <span key={x.id} className="chip task-chip" onPointerDown={(e) => longPress(e, () => ({ kind: 'task', task: x, x: e.clientX, y: e.clientY }))}>
                ⠿ {x.title}
              </span>
            ))}
          </div>
        </>
      )}

      <div className="timeline" ref={gridRef} style={{ height: y(DAY_END) }}
        onClick={(e) => {
          if (e.target !== e.currentTarget && !(e.target as HTMLElement).classList.contains('hour-line')) return
          const start = clamp(snap(minuteAt(e.clientY) - 15), DAY_START, DAY_END - 60)
          setEdit({ date, start, end: start + 60, kind: 'study', sphereId: KIND_SPHERE.study })
        }}>
        {hours.map((h) => (
          <div key={h} className="hour-line" style={{ top: y(h) }}><span>{minToTime(h % 1440)}</span></div>
        ))}

        {/* Сделано: фокус-сессии */}
        {sessions.map((s) => {
          const st = new Date(s.start); const en = new Date(s.end)
          const a = clamp(st.getHours() * 60 + st.getMinutes(), DAY_START, DAY_END)
          const b = clamp(en.getHours() * 60 + en.getMinutes() || DAY_END, a + 5, DAY_END)
          return <div key={s.id} className="done-bar" style={{ top: y(a), height: (b - a) * PX }} title={`${s.minutes}′`} />
        })}

        {/* План */}
        {blocks.map((b) => {
          const [s, e] = view(b)
          const c = color(b)
          const active = drag && drag.kind !== 'task' && drag.id === b.id
          return (
            <div key={b.id} className={'plan-block' + (active ? ' dragging' : '')}
              style={{ top: y(s), height: Math.max(18, (e - s) * PX - 2), borderColor: c, background: `${c}26`, boxShadow: active ? `0 0 16px ${c}` : undefined }}
              onPointerDown={(ev) => longPress(ev, () => ({ kind: 'move', id: b.id, startY: ev.clientY, start: b.start, end: b.end, cur: ev.clientY }))}
              onClick={(ev) => { ev.stopPropagation(); if (!moved.current) setEdit(b) }}>
              <div className="title" style={{ color: c }}>{b.kind === 'study' && '📚 '}{b.title}</div>
              {(e - s) >= 30 && <div className="time">{minToTime(s)}–{minToTime(e % 1440 === 0 && e ? 1440 : e)}</div>}
              <div className="resize" onPointerDown={(ev) => {
                ev.stopPropagation(); moved.current = true
                setD({ kind: 'resize', id: b.id, startY: ev.clientY, start: b.start, end: b.end, cur: ev.clientY })
              }} />
            </div>
          )
        })}

        {date === todayISO() && nowMin >= DAY_START && <div className="now-line" style={{ top: y(nowMin) }} />}
      </div>
      <div className="dim small" style={{ margin: '10px 4px', lineHeight: 1.45 }}>{t('plan.dragHint')}</div>

      {drag?.kind === 'task' && <div className="drag-ghost" style={{ left: drag.x, top: drag.y }}>{drag.task.title}</div>}
      <BlockSheet block={edit} onClose={() => setEdit(null)} />
    </div>
  )
}
