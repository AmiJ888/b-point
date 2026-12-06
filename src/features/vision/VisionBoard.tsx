/* ==========================================================
   Визуал-борд: сетка фото с подписями.
   Добавить фото → тап по карточке, чтобы изменить подпись/сферу/порядок.
   «Смотреть» — полноэкранный режим, «Обои» — картинка для экрана блокировки.
   ========================================================== */
import { useEffect, useState } from 'react'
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

  return (
    <div>
      {cards.length > 0 && (
        <div className="row" style={{ marginBottom: 12 }}>
          <button className="btn grow" onClick={() => setViewer(0)}>▶ {t('vision.view')}</button>
          <button className="btn grow" onClick={() => setWallOpen(true)}>🖼 {t('vision.wallpaper')}</button>
        </div>
      )}
      {cards.length === 0 && <div className="card empty" style={{ marginBottom: 12 }}>{t('vision.empty')}</div>}

      <div className="vb-grid">
        {cards.map((c) => (
          <button key={c.id} className="vb-card" onClick={() => setEditing(c)}>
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

      <CardSheet card={editing} cards={cards} onClose={() => setEditing(undefined)} />
      {viewer !== null && <VisionViewer cards={cards} start={viewer} onClose={() => setViewer(null)} />}
      <WallpaperSheet open={wallOpen} cards={cards} onClose={() => setWallOpen(false)} />
    </div>
  )
}

/** Редактирование карточки: подпись, сфера, порядок, удаление. */
function CardSheet({ card, cards, onClose }: { card?: VisionCard; cards: VisionCard[]; onClose: () => void }) {
  const { t } = useTranslation()
  const spheres = useLiveQuery(() => db.spheres.orderBy('order').toArray(), []) ?? []
  const [caption, setCaption] = useState('')
  const [sphereId, setSphereId] = useState<string | undefined>()

  useEffect(() => {
    setCaption(card?.caption ?? '')
    setSphereId(card?.sphereId)
  }, [card])

  if (!card) return null
  const idx = cards.findIndex((c) => c.id === card.id)

  /** Поменять местами с соседней карточкой. */
  async function move(d: -1 | 1) {
    const other = cards[idx + d]
    if (!other || !card) return
    await db.transaction('rw', db.visionCards, async () => {
      await db.visionCards.update(card.id, { order: other.order })
      await db.visionCards.update(other.id, { order: card.order })
    })
  }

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
        <div className="row">
          <button className="btn grow" disabled={idx <= 0} onClick={() => move(-1)}>←</button>
          <button className="btn grow" disabled={idx >= cards.length - 1} onClick={() => move(1)}>→</button>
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
