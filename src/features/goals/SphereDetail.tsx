/* Сфера жизни: цель на 3 месяца, «зачем мне это», видение, шаги/вехи с датами и галочками. */
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../../db/db'
import type { Sphere } from '../../db/types'
import { useSettings } from '../../lib/store'
import { fmt } from '../../lib/dates'
import { Header, ProgressBar } from '../../components/ui'
import { Icon } from '../../components/Icon'

export function SphereDetail() {
  const { id = '' } = useParams()
  const sp = useLiveQuery(() => db.spheres.get(id), [id])
  if (!sp) return <div className="screen" />
  return <SphereForm key={sp.id} sp={sp} />
}

function SphereForm({ sp }: { sp: Sphere }) {
  const { t } = useTranslation()
  const s = useSettings()
  const ms = useLiveQuery(() => db.milestones.where('sphereId').equals(sp.id).toArray()
    .then((a) => a.sort((x, y) => (x.date ?? '9').localeCompare(y.date ?? '9'))), [sp.id]) ?? []
  const [f, setF] = useState({ goal: sp.goal ?? '', why: sp.why ?? '', vision: sp.vision ?? '' })
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  useEffect(() => { setF({ goal: sp.goal ?? '', why: sp.why ?? '', vision: sp.vision ?? '' }) }, [sp.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k: keyof typeof f, v: string) => { setF({ ...f, [k]: v }); db.spheres.update(sp.id, { [k]: v }) }
  const done = ms.filter((m) => m.done).length

  async function add() {
    if (!title.trim()) return
    await db.milestones.add({ id: uid(), sphereId: sp.id, title: title.trim(), date: date || undefined, done: false })
    setTitle(''); setDate('')
  }

  return (
    <div className="screen">
      <Header title={`${sp.emoji} ${sp.name}`} back />
      <div style={{ height: 4, borderRadius: 2, background: sp.color, boxShadow: `0 0 12px ${sp.color}`, margin: '-6px 0 18px' }} />
      <div className="stack">
        <div className="field"><label>🎯 {t('spheres.goal')}</label><textarea value={f.goal} placeholder={t('spheres.goalPh')} onChange={(e) => set('goal', e.target.value)} style={{ minHeight: 70 }} /></div>
        <div className="field"><label>💡 {t('spheres.why')}</label><textarea value={f.why} placeholder={t('spheres.whyPh')} onChange={(e) => set('why', e.target.value)} style={{ minHeight: 70 }} /></div>
        <div className="field"><label>✨ {t('spheres.vision')}</label><textarea value={f.vision} placeholder={t('pointB.spherePh')} onChange={(e) => set('vision', e.target.value)} style={{ minHeight: 70 }} /></div>
      </div>

      <div className="spread">
        <div className="section-title">{t('spheres.milestones')}</div>
        {ms.length > 0 && <span className="muted small">{t('spheres.progress', { done, total: ms.length })}</span>}
      </div>
      {ms.length > 0 && <div style={{ marginBottom: 10 }}><ProgressBar value={done / ms.length} /></div>}
      {ms.length === 0 && <div className="dim small" style={{ margin: '0 4px 10px' }}>{t('spheres.noMilestones')}</div>}
      {ms.length > 0 && (
        <div className="list" style={{ marginBottom: 10 }}>
          {ms.map((m) => (
            <div key={m.id} className={'check-row' + (m.done ? ' done' : '')}>
              <button className="icon-btn" style={{ margin: -7 }} onClick={() => db.milestones.update(m.id, { done: !m.done })} aria-pressed={m.done}>
                <span className={'check' + (m.done ? ' on' : '')}><Icon name="check" size={18} stroke={2.6} /></span>
              </button>
              <span className="label">
                <div style={{ textDecoration: m.done ? 'line-through' : undefined }}>{m.title}</div>
                {m.date && <div className="muted small">📅 {fmt(m.date, s.lang, 'd MMMM')}</div>}
              </span>
              <button className="icon-btn dim" onClick={() => db.milestones.delete(m.id)} aria-label={t('common.delete')}><Icon name="close" size={18} /></button>
            </div>
          ))}
        </div>
      )}
      <div className="card tight stack" style={{ gap: 8 }}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('spheres.milestonePh')} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <div className="row">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <button className="btn primary" disabled={!title.trim()} onClick={add}><Icon name="plus" size={20} /></button>
        </div>
      </div>
    </div>
  )
}
