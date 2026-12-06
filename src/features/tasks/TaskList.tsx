/* Список задач с галочками. */
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import type { Task } from '../../db/types'
import { Icon } from '../../components/Icon'
import { fmt, todayISO } from '../../lib/dates'
import { useSettings } from '../../lib/store'

export function toggleTask(t: Task) {
  return db.tasks.update(t.id, { done: !t.done, doneAt: !t.done ? new Date().toISOString() : undefined })
}

export function TaskList({ tasks, onEdit }: { tasks: Task[]; onEdit: (t: Task) => void }) {
  const { t } = useTranslation()
  const s = useSettings()
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? []
  const today = todayISO()
  return (
    <div className="list">
      {tasks.map((task) => {
        const p = projects.find((x) => x.id === task.projectId)
        const overdue = !task.done && task.deadline && task.deadline < today
        return (
          <div key={task.id} className={'check-row' + (task.done ? ' done' : '')}>
            <button className="icon-btn" onClick={() => toggleTask(task)} style={{ margin: -7 }} aria-pressed={task.done}>
              <span className={'check' + (task.done ? ' on' : '')}><Icon name="check" size={18} stroke={2.6} /></span>
            </button>
            <button className="label" onClick={() => onEdit(task)} style={{ textAlign: 'left', minHeight: 44 }}>
              <div style={{ textDecoration: task.done ? 'line-through' : undefined }}>{task.title}</div>
              <div className="small muted row" style={{ gap: 8, marginTop: 2 }}>
                {task.time && <span>{task.time}</span>}
                {p && <span className="row" style={{ gap: 4 }}><span style={{ width: 7, height: 7, borderRadius: 4, background: p.color }} />{p.name}</span>}
                {task.deadline && <span className={overdue ? 'pink' : ''}>⏳ {fmt(task.deadline, s.lang)}{overdue ? ` · ${t('tasks.overdue')}` : ''}</span>}
              </div>
            </button>
          </div>
        )
      })}
    </div>
  )
}
