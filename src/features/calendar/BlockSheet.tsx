/* Блок плана дня: название, тип, сфера, время, экзамен; запуск фокуса по блоку. */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../../db/db'
import type { BlockKind, ExamId, PlanBlock } from '../../db/types'
import { Sheet } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { minToTime } from '../today/NowNext'

export const KIND_SPHERE: Record<BlockKind, string | undefined> = {
  study: 'sph-study', workout: 'sph-health', project: 'sph-career', rest: 'sph-rest', other: undefined,
}
const KINDS: BlockKind[] = ['study', 'workout', 'project', 'rest', 'other']
const toMin = (v: string) => { const [h, m] = v.split(':').map(Number); return h * 60 + (m || 0) }

export function BlockSheet({ block, onClose }: { block: Partial<PlanBlock> | null; onClose: () => void }) {
  const { t } = useTranslation()
  const nav = useNavigate()
  const spheres = useLiveQuery(() => db.spheres.orderBy('order').toArray(), []) ?? []
  const [f, setF] = useState<Partial<PlanBlock>>({})
  useEffect(() => { if (block) setF(block) }, [block])
  if (!block) return null
  const isNew = !block.id
  const set = (p: Partial<PlanBlock>) => setF((x) => ({ ...x, ...p }))
  const kind = f.kind ?? 'study'
  const title = f.title?.trim() || t(`plan.kinds.${kind}`)

  async function save(): Promise<string | undefined> {
    const start = f.start ?? 9 * 60
    const end = Math.max(start + 15, f.end ?? start + 60)
    const data = { date: f.date!, start, end, title, kind, sphereId: f.sphereId, examId: kind === 'study' ? f.examId : undefined, taskId: f.taskId }
    if (isNew) { const id = uid(); await db.planBlocks.add({ id, ...data }); return id }
    await db.planBlocks.update(block!.id!, data)
    return block!.id
  }
  async function remove() {
    if (!isNew && confirm(t('plan.deleteBlock'))) { await db.planBlocks.delete(block!.id!); onClose() }
  }

  return (
    <Sheet open onClose={onClose} title={isNew ? t('plan.newBlock') : t('plan.editBlock')}>
      <div className="stack">
        <div className="chips">
          {KINDS.map((k) => (
            <button key={k} className={'chip' + (kind === k ? ' active' : '')} onClick={() => set({ kind: k, sphereId: KIND_SPHERE[k] })}>{t(`plan.kinds.${k}`)}</button>
          ))}
        </div>
        <div className="field"><label>{t('calendar.title')}</label><input value={f.title ?? ''} placeholder={t(`plan.kinds.${kind}`)} onChange={(e) => set({ title: e.target.value })} /></div>
        <div className="row">
          <div className="field grow"><label>{t('plan.from')}</label><input type="time" step={900} value={minToTime(f.start ?? 540)} onChange={(e) => e.target.value && set({ start: toMin(e.target.value) })} /></div>
          <div className="field grow"><label>{t('plan.to')}</label><input type="time" step={900} value={minToTime(Math.min(f.end ?? 600, 1439))} onChange={(e) => e.target.value && set({ end: toMin(e.target.value) })} /></div>
        </div>
        {kind === 'study' && (
          <div className="field">
            <label>{t('plan.exam')}</label>
            <div className="chips">
              {(['sat', 'ielts'] as ExamId[]).map((x) => (
                <button key={x} className={'chip' + (f.examId === x ? ' active' : '')} onClick={() => set({ examId: f.examId === x ? undefined : x })}>{x.toUpperCase()}</button>
              ))}
            </div>
          </div>
        )}
        <div className="chips">
          {spheres.map((s) => (
            <button key={s.id} className={'chip' + (f.sphereId === s.id ? ' active' : '')} onClick={() => set({ sphereId: s.id })}>
              <i className="dot" style={{ background: s.color }} /> {s.name}
            </button>
          ))}
        </div>
        <button className="btn primary block" onClick={async () => { await save(); onClose() }}>{t('common.save')}</button>
        {kind === 'study' && (
          <button className="btn block" onClick={async () => { const id = await save(); onClose(); nav(`/focus?block=${id}${f.examId ? `&exam=${f.examId}` : ''}`) }}>
            <span className="pink"><Icon name="play" /></span> {t('plan.startFocus')}
          </button>
        )}
        {!isNew && <button className="btn danger block" onClick={remove}>{t('common.delete')}</button>}
      </div>
    </Sheet>
  )
}
