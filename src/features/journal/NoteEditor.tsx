/* ==========================================================
   Редактор записи: заголовок + текст, настроение, фото, закрепление.
   Сохраняется автоматически при каждом изменении.
   ========================================================== */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { db } from '../../db/db'
import type { Note } from '../../db/types'
import { useSettings } from '../../lib/store'
import { fmt } from '../../lib/dates'
import { compressImage, pickImages } from '../../lib/image'
import { Icon } from '../../components/Icon'
import { VisionViewer } from '../vision/VisionViewer'
import { isEmptyNote, splitNote } from './notes'

export function NoteEditor() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  const nav = useNavigate()
  const s = useSettings()
  const moods = t('journal.moods', { returnObjects: true }) as string[]
  const [note, setNote] = useState<Note | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [viewer, setViewer] = useState<number | null>(null)
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const saveTimer = useRef<number | undefined>(undefined)
  const latest = useRef<Note | null>(null)

  useEffect(() => {
    db.notes.get(id).then((n) => {
      if (!n) return nav('/journal', { replace: true })
      const p = splitNote(n.text)
      setNote(n); latest.current = n
      setTitle(p.title); setBody(p.body)
    })
    // При выходе: пустую запись удаляем, остальное — досохраняем.
    return () => {
      window.clearTimeout(saveTimer.current)
      const n = latest.current
      if (!n) return
      if (isEmptyNote(n)) db.notes.delete(n.id)
      else db.notes.put(n)
    }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Текстовое поле растёт вместе с текстом.
  useEffect(() => {
    const el = bodyRef.current
    if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px' }
  }, [body, note])

  /** Обновить запись и сохранить с небольшой задержкой. */
  function patch(p: Partial<Note>, immediate = false) {
    if (!latest.current) return
    const n = { ...latest.current, ...p, updatedAt: new Date().toISOString() }
    latest.current = n
    setNote(n)
    window.clearTimeout(saveTimer.current)
    if (immediate) db.notes.put(n)
    else saveTimer.current = window.setTimeout(() => db.notes.put(n), 400)
  }

  const setText = (ti: string, bo: string) => {
    setTitle(ti); setBody(bo)
    patch({ text: bo ? `${ti}\n${bo}` : ti })
  }

  async function addPhoto() {
    const files = await pickImages(true)
    const data = await Promise.all(files.map((f) => compressImage(f)))
    if (data.length) patch({ photos: [...(latest.current?.photos ?? []), ...data] }, true)
  }

  async function remove() {
    if (!note || !confirm(t('journal.deleteConfirm'))) return
    latest.current = null
    await db.notes.delete(note.id)
    nav('/journal', { replace: true })
  }

  if (!note) return <div className="screen" />
  const when = new Date(note.updatedAt)

  return (
    <div className="screen note-editor">
      <div className="spread" style={{ minHeight: 44 }}>
        <button className="btn ghost" style={{ paddingLeft: 0 }} onClick={() => nav('/journal')}>
          <Icon name="back" size={22} /> {t('journal.title')}
        </button>
        <div className="row" style={{ gap: 0 }}>
          <button className="icon-btn pink" onClick={addPhoto} aria-label={t('journal.addPhoto')}><Icon name="image" size={22} /></button>
          <button className={'icon-btn ' + (note.pinned ? 'pink' : 'dim')} onClick={() => patch({ pinned: !note.pinned }, true)}
            aria-label={note.pinned ? t('journal.unpin') : t('journal.pin')}><Icon name="pin" size={22} /></button>
          <button className="icon-btn dim" onClick={remove} aria-label={t('common.delete')}><Icon name="trash" size={22} /></button>
        </div>
      </div>

      <div className="dim small" style={{ textAlign: 'center', margin: '6px 0 14px' }}>
        {fmt(note.date, s.lang, 'd MMMM yyyy')}, {when.toLocaleTimeString(s.lang, { hour: '2-digit', minute: '2-digit' })}
      </div>

      {/* Настроение */}
      <div className="mood-row">
        <span className="muted small">{t('journal.todayPrompt')}</span>
        <div className="row" style={{ gap: 2 }}>
          {moods.map((m, i) => (
            <button key={i} className={'mood' + (note.mood === i + 1 ? ' on' : '')} onClick={() => patch({ mood: note.mood === i + 1 ? undefined : i + 1 }, true)}>{m}</button>
          ))}
        </div>
      </div>

      <input className="note-title-input" value={title} placeholder={t('journal.untitled')}
        onChange={(e) => setText(e.target.value, body)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); bodyRef.current?.focus() } }}
        autoFocus={!note.text} />
      <textarea ref={bodyRef} className="note-body" value={body} placeholder={t('journal.placeholder').split('\n').pop()}
        onChange={(e) => setText(title, e.target.value)} />

      {note.photos && note.photos.length > 0 && (
        <div className="vb-grid" style={{ marginTop: 12 }}>
          {note.photos.map((p, i) => (
            <div key={i} className="vb-card" style={{ aspectRatio: '1' }}>
              <img src={p} alt="" onClick={() => setViewer(i)} />
              <button className="photo-x" onClick={() => patch({ photos: note.photos!.filter((_, k) => k !== i) }, true)} aria-label={t('common.delete')}>
                <Icon name="close" size={16} stroke={2.4} />
              </button>
            </div>
          ))}
        </div>
      )}
      {viewer !== null && (
        <VisionViewer cards={note.photos!.map((data, i) => ({ id: String(i), data, order: i }))} start={viewer} onClose={() => setViewer(null)} />
      )}
    </div>
  )
}
