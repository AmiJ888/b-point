/* ==========================================================
   Дневник в стиле Apple Notes: поиск, закреплённые,
   группы «Сегодня / Вчера / Предыдущие 7 дней / месяцы».
   ========================================================== */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import type { Note } from '../../db/types'
import { useSettings } from '../../lib/store'
import { addDaysISO, fmt, todayISO } from '../../lib/dates'
import { Header } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { createNote, isEmptyNote, splitNote } from './notes'

export function JournalScreen() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const s = useSettings()
  const [q, setQ] = useState('')
  const notes = useLiveQuery(() => db.notes.orderBy('updatedAt').reverse().toArray(), []) ?? []
  const moods = t('journal.moods', { returnObjects: true }) as string[]

  const today = todayISO()
  const visible = notes
    .filter((n) => !isEmptyNote(n))
    .filter((n) => !q.trim() || n.text.toLowerCase().includes(q.trim().toLowerCase()))

  // Группировка как в «Заметках»
  const groupOf = (n: Note) => {
    if (n.pinned) return t('journal.pinned')
    if (n.date === today) return t('journal.today')
    if (n.date === addDaysISO(today, -1)) return t('journal.yesterday')
    if (n.date >= addDaysISO(today, -7)) return t('journal.week')
    return fmt(n.date, s.lang, 'LLLL yyyy')
  }
  const groups: [string, Note[]][] = []
  for (const n of [...visible.filter((x) => x.pinned), ...visible.filter((x) => !x.pinned)]) {
    const g = groupOf(n)
    const last = groups[groups.length - 1]
    if (last && last[0] === g) last[1].push(n)
    else groups.push([g, [n]])
  }

  async function add() {
    nav(`/journal/${await createNote()}`)
  }

  return (
    <div className="screen">
      <Header title={t('journal.title')} back />
      <div className="search">
        <Icon name="search" size={18} />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('journal.search')} />
      </div>

      {visible.length === 0 && <div className="card empty" style={{ marginTop: 16 }}>{q ? t('journal.noResults') : t('journal.empty')}</div>}

      {groups.map(([g, list]) => (
        <div key={g}>
          <div className="section-title" style={{ textTransform: 'none', fontSize: 20, fontWeight: 700, color: 'var(--text)', letterSpacing: 0 }}>
            {g === t('journal.pinned') && <span className="pink">📌 </span>}{g.charAt(0).toUpperCase() + g.slice(1)}
          </div>
          <div className="list">
            {list.map((n) => {
              const { title, body } = splitNote(n.text)
              return (
                <button key={n.id} className="list-row note-row" onClick={() => nav(`/journal/${n.id}`)}>
                  <div className="grow">
                    <div className="note-title">{title.trim() || t('journal.untitled')}</div>
                    <div className="note-sub">
                      <span>{n.date === today ? new Date(n.updatedAt).toLocaleTimeString(s.lang, { hour: '2-digit', minute: '2-digit' }) : fmt(n.date, s.lang, 'dd.MM.yy')}</span>
                      <span className="muted">{body.trim().split('\n')[0] || t('journal.noText')}</span>
                    </div>
                  </div>
                  {n.mood && <span style={{ fontSize: 20 }}>{moods[n.mood - 1]}</span>}
                  {n.photos?.[0] && <img src={n.photos[0]} alt="" className="note-thumb" />}
                </button>
              )
            })}
          </div>
        </div>
      ))}

      <div className="muted small" style={{ textAlign: 'center', marginTop: 20 }}>{t('journal.count', { count: visible.length })}</div>

      {/* Кнопка «новая запись» — как в Заметках, внизу справа */}
      <button className="compose-btn" onClick={add} aria-label={t('journal.newNote')}><Icon name="edit" size={26} /></button>
    </div>
  )
}
