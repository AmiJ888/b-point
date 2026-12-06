/* Фото прогресса (по желанию) и сравнение «до / сейчас» со шторкой-ползунком. */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../../db/db'
import { useSettings } from '../../lib/store'
import { fmt, todayISO } from '../../lib/dates'
import { compressImage, pickImages } from '../../lib/image'
import { Icon } from '../../components/Icon'
import { VisionViewer } from '../vision/VisionViewer'

export function Photos() {
  const { t } = useTranslation()
  const s = useSettings()
  const photos = useLiveQuery(() => db.photos.orderBy('date').toArray(), []) ?? []
  const [compare, setCompare] = useState(false)
  const [a, setA] = useState<string>()
  const [b, setB] = useState<string>()
  const [split, setSplit] = useState(50)
  const [viewer, setViewer] = useState<number | null>(null)
  const [selecting, setSelecting] = useState(false)

  async function add() {
    const files = await pickImages(true)
    for (const f of files) await db.photos.add({ id: uid(), date: todayISO(), kind: 'progress', data: await compressImage(f) })
  }

  const before = photos.find((p) => p.id === a) ?? photos[0]
  const after = photos.find((p) => p.id === b) ?? photos[photos.length - 1]

  return (
    <div>
      <div className="row">
        <button className="btn primary grow" onClick={add}><Icon name="plus" size={20} /> {t('sport.addPhoto')}</button>
        {photos.length > 1 && <button className={'btn' + (compare ? ' active' : '')} onClick={() => setCompare(!compare)}>⇄ {t('sport.compare')}</button>}
      </div>
      <div className="dim small" style={{ margin: '10px 4px', lineHeight: 1.45 }}>{photos.length ? t('sport.photoHint') : t('sport.noPhotos')}</div>

      {compare && before && after && (
        <div className="card" style={{ padding: 10, marginBottom: 14 }}>
          <div className="compare">
            <img src={after.data} alt="" />
            <img src={before.data} alt="" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }} />
            <div className="compare-line" style={{ left: `${split}%` }} />
            <span className="compare-tag" style={{ left: 8 }}>{t('sport.before')} · {fmt(before.date, s.lang, 'd MMM')}</span>
            <span className="compare-tag" style={{ right: 8 }}>{t('sport.now')} · {fmt(after.date, s.lang, 'd MMM')}</span>
          </div>
          <input type="range" min={0} max={100} value={split} onChange={(e) => setSplit(+e.target.value)} />
          <button className="btn ghost small block" onClick={() => setSelecting(!selecting)}>{t('sport.pickTwo')}</button>
          {selecting && (
            <div className="stack" style={{ gap: 8 }}>
              {[['before', before.id, setA], ['now', after.id, setB]].map(([k, cur, set]) => (
                <div key={k as string}>
                  <div className="muted small" style={{ marginBottom: 4 }}>{t(`sport.${k as 'before' | 'now'}`)}</div>
                  <div className="vb-strip" style={{ margin: 0, padding: 0 }}>
                    {photos.map((p) => (
                      <button key={p.id} onClick={() => (set as (v: string) => void)(p.id)} className="vb-card"
                        style={{ flex: '0 0 64px', aspectRatio: '3/4', borderColor: p.id === cur ? 'var(--pink)' : undefined, boxShadow: p.id === cur ? 'var(--glow-sm)' : 'none' }}>
                        <img src={p.data} alt="" />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="vb-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        {[...photos].reverse().map((p) => (
          <div key={p.id} className="vb-card">
            <img src={p.data} alt="" onClick={() => setViewer(photos.length - 1 - photos.indexOf(p))} />
            <div className="cap">{fmt(p.date, s.lang, 'd MMM')}</div>
            <button className="photo-x" onClick={() => confirm(t('sport.deletePhoto')) && db.photos.delete(p.id)} aria-label={t('common.delete')}>
              <Icon name="close" size={14} stroke={2.4} />
            </button>
          </div>
        ))}
      </div>
      {viewer !== null && (
        <VisionViewer cards={[...photos].reverse().map((p, i) => ({ id: p.id, data: p.data, caption: fmt(p.date, s.lang, 'd MMMM'), order: i }))}
          start={viewer} onClose={() => setViewer(null)} />
      )}
    </div>
  )
}
