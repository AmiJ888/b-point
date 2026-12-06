/* Шаблоны дня: сохранить текущий план как шаблон и применить одним тапом. */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../../db/db'
import type { ISODate } from '../../db/types'
import { Sheet } from '../../components/ui'
import { Icon } from '../../components/Icon'

export function TemplatesSheet({ open, date, onClose }: { open: boolean; date: ISODate; onClose: () => void }) {
  const { t } = useTranslation()
  const templates = useLiveQuery(() => db.dayTemplates.toArray(), []) ?? []
  const blocks = useLiveQuery(() => db.planBlocks.where('date').equals(date).toArray(), [date]) ?? []
  const [name, setName] = useState('')

  async function saveTpl() {
    if (!name.trim() || !blocks.length) return
    await db.dayTemplates.add({
      id: uid(), name: name.trim(),
      // задачи к шаблону не привязываем — только время, тип и название
      blocks: blocks.map(({ start, end, title, kind, sphereId, examId }) => ({ start, end, title, kind, sphereId, examId })),
    })
    setName('')
  }
  async function apply(id: string) {
    const tpl = templates.find((x) => x.id === id)
    if (!tpl) return
    await db.planBlocks.bulkAdd(tpl.blocks.map((b) => ({ ...b, id: uid(), date })))
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('plan.templates')}>
      <div className="stack">
        {templates.length === 0 ? <div className="muted small">{t('plan.noTemplates')}</div> : (
          <div className="list">
            {templates.map((x) => (
              <div key={x.id} className="list-row">
                <span className="grow"><div style={{ fontWeight: 600 }}>{x.name}</div><div className="muted small">{x.blocks.length} ▪</div></span>
                <button className="btn primary" onClick={() => apply(x.id)}>{t('plan.apply')}</button>
                <button className="icon-btn dim" onClick={() => confirm(t('plan.deleteTemplate')) && db.dayTemplates.delete(x.id)} aria-label={t('common.delete')}><Icon name="trash" size={20} /></button>
              </div>
            ))}
          </div>
        )}
        {blocks.length > 0 && (
          <>
            <div className="section-title" style={{ marginTop: 10 }}>{t('plan.saveTemplate')}</div>
            <div className="row">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('plan.templateNamePh')} />
              <button className="btn primary" disabled={!name.trim()} onClick={saveTpl}>{t('common.save')}</button>
            </div>
          </>
        )}
      </div>
    </Sheet>
  )
}
