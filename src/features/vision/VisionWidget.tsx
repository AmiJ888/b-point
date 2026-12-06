/* Виджет визуал-борда на главном экране: лента фото, тап — полноэкранный режим.
   Каждый день первым показывается другое фото — чтобы борд не «приедался». */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { todayISO, daysBetween } from '../../lib/dates'
import { Icon } from '../../components/Icon'
import { addVisionPhotos, useVisionCards } from './VisionBoard'
import { VisionViewer } from './VisionViewer'

export function VisionWidget() {
  const { t } = useTranslation()
  const cards = useVisionCards()
  const [viewer, setViewer] = useState<number | null>(null)

  // Сдвигаем ленту по дням: сегодня первым идёт фото № (день % количество).
  const shift = cards.length ? daysBetween('2026-01-01', todayISO()) % cards.length : 0
  const rotated = [...cards.slice(shift), ...cards.slice(0, shift)]

  return (
    <div>
      <div className="spread">
        <div className="section-title">{t('vision.title')}</div>
        <Link to="/goals/board" className="btn ghost small">{t('common.edit')}</Link>
      </div>
      {cards.length === 0 ? (
        <button className="card vb-add row" style={{ width: '100%', minHeight: 96, borderRadius: 'var(--radius)' }} onClick={addVisionPhotos}>
          <Icon name="plus" size={26} />
          <span style={{ maxWidth: 240, textAlign: 'left', fontWeight: 500 }}>{t('vision.add')}</span>
        </button>
      ) : (
        <div className="vb-strip">
          {rotated.map((c, i) => (
            <button key={c.id} className="vb-card" onClick={() => setViewer(i)}>
              <img src={c.data} alt="" loading="lazy" />
              {c.caption && <div className="cap">{c.caption}</div>}
            </button>
          ))}
        </div>
      )}
      {viewer !== null && <VisionViewer cards={rotated} start={viewer} onClose={() => setViewer(null)} />}
    </div>
  )
}
