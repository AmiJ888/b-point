/* Полноэкранный просмотр визуал-борда: листаешь свайпом, тап — закрыть. */
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { VisionCard } from '../../db/types'

export function VisionViewer({ cards, start = 0, onClose }: { cards: VisionCard[]; start?: number; onClose: () => void }) {
  const { t } = useTranslation()
  const [i, setI] = useState(start)
  const touchX = useRef<number | null>(null)

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  if (!cards.length) return null
  const card = cards[Math.min(i, cards.length - 1)]
  const go = (d: number) => setI((p) => (p + d + cards.length) % cards.length)

  return (
    <div className="viewer" onClick={onClose}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return
        const dx = e.changedTouches[0].clientX - touchX.current
        touchX.current = null
        if (Math.abs(dx) > 40) { e.preventDefault(); go(dx < 0 ? 1 : -1) }
      }}>
      <img key={card.id} src={card.data} alt="" className="viewer-img" />
      {card.caption && <div className="viewer-caption">{card.caption}</div>}
      <div className="viewer-dots">
        {cards.map((c, k) => <span key={c.id} className={k === i ? 'on' : ''} />)}
      </div>
      <div className="viewer-hint">{t('vision.tapToClose')}</div>
    </div>
  )
}
