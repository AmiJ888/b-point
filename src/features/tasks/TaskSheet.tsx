/* Шторка создания / редактирования задачи. */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../../db/db'
import type { Task } from '../../db/types'
import { Sheet } from '../../components/ui'
import { todayISO } from '../../lib/dates'

export function TaskSheet({ open, task, defaults, onClose }: {
  open: boolean
  task?: Task
  defaults?: Partial<Task>
  onClose: () => void
}) {
  const { t } = useTranslation()
  const projects = useLiveQuery(() => db.projects.orderBy('order').filter((p) => !p.archived).toArray(), []) ?? []
  const [f, setF] = useState<Partial<Task>>({})

  useEffect(() => {
    if (open) setF(task ?? { date: todayISO(), ...defaults })
  }, [open, task]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (patch: Partial<Task>) => setF((p) => ({ ...p, ...patch }))

  async function save() {
    if (!f.title?.trim()) return
    const data = {
      title: f.title.trim(),
      date: f.date || undefined,
      deadline: f.deadline || undefined,
      time: f.time || undefined,
      projectId: f.projectId || undefined,
    }
    if (task) await db.tasks.update(task.id, data)
    else await db.tasks.add({ id: uid(), ...data, done: false, order: Date.now() })
    onClose()
  }

  async function remove() {
    if (task && confirm(t('tasks.deleteConfirm'))) {
      await db.tasks.delete(task.id)
      onClose()
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={task ? t('common.edit') : t('tasks.add')}>
      <div className="stack">
        <div className="field">
          <label>{t('tasks.title')}</label>
          <input value={f.title ?? ''} onChange={(e) => set({ title: e.target.value })} autoFocus={!task} />
        </div>
        <div className="row">
          <div className="field grow">
            <label>{t('tasks.date')}</label>
            <input type="date" value={f.date ?? ''} onChange={(e) => set({ date: e.target.value })} />
          </div>
          <div className="field" style={{ width: 120 }}>
            <label>{t('tasks.time')}</label>
            <input type="time" value={f.time ?? ''} onChange={(e) => set({ time: e.target.value })} />
          </div>
        </div>
        <div className="field">
          <label>{t('tasks.deadline')} ({t('common.optional')})</label>
          <input type="date" value={f.deadline ?? ''} onChange={(e) => set({ deadline: e.target.value })} />
        </div>
        {projects.length > 0 && (
          <div className="field">
            <label>{t('tasks.project')}</label>
            <div className="chips">
              <button className={'chip' + (!f.projectId ? ' active' : '')} onClick={() => set({ projectId: undefined })}>{t('tasks.noProject')}</button>
              {projects.map((p) => (
                <button key={p.id} className={'chip' + (f.projectId === p.id ? ' active' : '')} onClick={() => set({ projectId: p.id })}>
                  <span style={{ width: 8, height: 8, borderRadius: 4, background: p.color }} /> {p.name}
                </button>
              ))}
            </div>
          </div>
        )}
        <button className="btn primary block" onClick={save} disabled={!f.title?.trim()}>{t('common.save')}</button>
        {task && <button className="btn danger block" onClick={remove}>{t('common.delete')}</button>}
      </div>
    </Sheet>
  )
}
