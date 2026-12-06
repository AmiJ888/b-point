/* ==========================================================
   Визуал-борд: сетка фото с подписями.
   Добавить фото → тап по карточке, чтобы изменить подпись/сферу/порядок.
   «Смотреть» — полноэкранный режим, «Обои» — картинка для экрана блокировки.
   ========================================================== */
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../../db/db'
import type { VisionCard } from '../../db/types'
import { compressImage, pickImages } from '../../lib/image'
import { Sheet } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { VisionViewer } from './VisionViewer'
import { makeWallpaper } from './wallpaper'

export function useVisionCards() {
  return useLiveQuery(() => db.visionCards.orderBy('order').toArray(), []) ?? []
}

/** Выбрать фото из галереи и добавить на борд. */
export async function addVisionPhotos() {
  const files = await pickImages(true)
  let order = Date.now()
  for (const f of files) {
    const data = await compressImage(f)
    await db.visionCards.add({ id: uid(), data, order: order++ })
  }
}

export function VisionBoard() {
  const { t } = useTranslation()
  const cards = useVisionCards()
  const spheres = useLiveQuery(() => db.spheres.toArray(), []) ?? []
  const [editing, setEditing] = useState<VisionCard | undefined>()
  const [viewer, setViewer] = useState<number | null>(null)
  const [wallOpen, setWallOpen] = useState(false)
  const reorder = useReorder(cards)

  return (
    <div>
      {cards.length > 0 && (
        <div className="row" style={{ marginBottom: 12 }}>
          <button className="btn grow" onClick={() => setViewer(0)}>▶ {t('vision.view')}</button>
          <button className="btn grow" onClick={() => setWallOpen(true)}>🖼 {t('vision.wallpaper')}</button>
        </div>
      )}
      {cards.length === 0 && <div className="card empty" style={{ marginBottom: 12 }}>{t('vision.empty')}</div>}
      {cards.length > 1 && <div className="dim small" style={{ margin: '0 4px 10px' }}>{t('vision.dragHint')}</div>}

      <div className="vb-grid">
        {reorder.list.map((c) => (
          <button key={c.id} data-vid={c.id} className={'vb-card' + (reorder.dragId === c.id ? ' dragging' : '')}
            onPointerDown={(e) => reorder.press(e, c.id)} onClick={() => !reorder.wasDrag() && setEditing(c)}
            onContextMenu={(e) => e.preventDefault()}>
            <img src={c.data} alt="" loading="lazy" />
            {c.sphereId && <span className="sph">{spheres.find((s) => s.id === c.sphereId)?.emoji}</span>}
            {c.caption && <div className="cap">{c.caption}</div>}
          </button>
        ))}
        <button className="vb-card vb-add" onClick={addVisionPhotos}>
          <Icon name="plus" size={30} />
          {t('vision.add')}
        </button>
      </div>

      <CardSheet card={editing} onClose={() => setEditing(undefined)} />
      {viewer !== null && <VisionViewer cards={cards} start={viewer} onClose={() => setViewer(null)} />}
      <WallpaperSheet open={wallOpen} cards={cards} onClose={() => setWallOpen(false)} />
    </div>
  )
}

/** Редактирование карточки: подпись, сфера, порядок, удаление. */
function CardSheet({ card, onClose }: { card?: VisionCard; onClose: () => void }) {
  const { t } = useTranslation()
  const spheres = useLiveQuery(() => db.spheres.orderBy('order').toArray(), []) ?? []
  const [caption, setCaption] = useState('')
  const [sphereId, setSphereId] = useState<string | undefined>()

  useEffect(() => {
    setCaption(card?.caption ?? '')
    setSphereId(card?.sphereId)
  }, [card])

  if (!card) return null
  async function save() {
    await db.visionCards.update(card!.id, { caption: caption.trim() || undefined, sphereId })
    onClose()
  }

  async function remove() {
    if (confirm(t('vision.deleteConfirm'))) {
      await db.visionCards.delete(card!.id)
      onClose()
    }
  }

  return (
    <Sheet open onClose={onClose}>
      <div className="stack">
        <img src={card.data} alt="" style={{ width: '100%', maxHeight: 280, objectFit: 'cover', borderRadius: 16 }} />
        <div className="field">
          <label>{t('vision.caption')}</label>
          <input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder={t('vision.captionPlaceholder')} />
        </div>
        <div className="chips">
          <button className={'chip' + (!sphereId ? ' active' : '')} onClick={() => setSphereId(undefined)}>{t('habits.noSphere')}</button>
          {spheres.map((s) => (
            <button key={s.id} className={'chip' + (sphereId === s.id ? ' active' : '')} onClick={() => setSphereId(s.id)}>{s.emoji} {s.name}</button>
          ))}
        </div>
        <button className="btn primary block" onClick={save}>{t('common.save')}</button>
        <button className="btn danger block" onClick={remove}>{t('common.delete')}</button>
      </div>
    </Sheet>
  )
}

/** Обои из борда: собираем картинку и даём сохранить в «Фото». */
function WallpaperSheet({ open, cards, onClose }: { open: boolean; cards: VisionCard[]; onClose: () => void }) {
  const { t } = useTranslation()
  const [url, setUrl] = useState<string>()
  const [blob, setBlob] = useState<Blob>()

  useEffect(() => {
    if (!open || !cards.length) return
    let alive = true
    makeWallpaper(cards, t('app.name')).then((b) => {
      if (!alive) return
      setBlob(b)
      setUrl(URL.createObjectURL(b))
    })
    return () => { alive = false }
  }, [open, cards, t])

  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  async function share() {
    if (!blob) return
    const file = new File([blob], 'b-point-wallpaper.jpg', { type: 'image/jpeg' })
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] }).catch(() => {})
    } else {
      const a = document.createElement('a')
      a.href = url!
      a.download = file.name
      a.click()
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('vision.wallpaperTitle')}>
      <div className="stack">
        {url ? (
          <img src={url} alt="" style={{ width: '55%', margin: '0 auto', borderRadius: 18, border: '1px solid var(--border)' }} />
        ) : (
          <div className="empty">{t('vision.making')}</div>
        )}
        <div className="muted small" style={{ lineHeight: 1.5 }}>{t('vision.wallpaperHint')}</div>
        <button className="btn primary block" disabled={!blob} onClick={share}>{t('vision.wallpaperShare')}</button>
      </div>
    </Sheet>
  )
}

/**
 * Перетаскивание карточек борда: удерживай ~0.3 с и веди пальцем.
 * Порядок меняется «вживую», сохраняется, когда отпускаешь палец.
 */
function useReorder(cards: VisionCard[]) {
  const [list, setList] = useState(cards)
  const [dragId, setDragId] = useState<string | null>(null)
  const dragRef = useRef<string | null>(null)
  const listRef = useRef(cards)
  const timer = useRef<number | undefined>(undefined)
  const start = useRef<{ x: number; y: number } | null>(null)
  const dragged = useRef(false)

  useEffect(() => { if (!dragRef.current) { setList(cards); listRef.current = cards } }, [cards])

  useEffect(() => {
    const noScroll = (e: TouchEvent) => { if (dragRef.current) e.preventDefault() }
    function move(e: PointerEvent) {
      if (!dragRef.current) {
        if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 8) { clearTimeout(timer.current); start.current = null }
        return
      }
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-vid]') as HTMLElement | null
      const over = el?.dataset.vid
      if (!over || over === dragRef.current) return
      const cur = listRef.current
      const from = cur.findIndex((c) => c.id === dragRef.current)
      const to = cur.findIndex((c) => c.id === over)
      const next = [...cur]
      next.splice(to, 0, next.splice(from, 1)[0])
      listRef.current = next
      setList(next)
    }
    async function up() {
      clearTimeout(timer.current); start.current = null
      if (!dragRef.current) return
      dragRef.current = null; setDragId(null)
      await db.transaction('rw', db.visionCards, async () => {
        await Promise.all(listRef.current.map((c, i) => db.visionCards.update(c.id, { order: i })))
      })
    }
    document.addEventListener('touchmove', noScroll, { passive: false })
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      document.removeEventListener('touchmove', noScroll)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [])

  return {
    list, dragId,
    press(e: React.PointerEvent, id: string) {
      dragged.current = false
      start.current = { x: e.clientX, y: e.clientY }
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => {
        start.current = null; dragged.current = true
        dragRef.current = id; setDragId(id); navigator.vibrate?.(15)
      }, 300)
    },
    wasDrag: () => dragged.current,
  }
}
