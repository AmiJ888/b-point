/* «Проекты» (вкладка Трекинга): карточки активных проектов и архив. */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../../db/db'
import type { Project, Task } from '../../db/types'
import { useSettings } from '../../lib/store'
import { fmt, todayISO } from '../../lib/dates'
import { ProgressBar, Segmented } from '../../components/ui'
import { Icon } from '../../components/Icon'

/** Процент выполнения проекта по задачам. */
export function projectProgress(tasks: Task[]) {
  if (!tasks.length) return 0
  return tasks.filter((x) => x.done).length / tasks.length
}

export const PROJECT_COLORS = ['#FF2D78', '#3DA9FC', '#B46CFF', '#FF9F43', '#3DDC97', '#FFD43B', '#FF7EB6', '#6C7BFF']

export function ProjectsScreen() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const [tab, setTab] = useState<'active' | 'archive'>('active')
  const projects = useLiveQuery(() => db.projects.orderBy('order').toArray(), []) ?? []
  const tasks = useLiveQuery(() => db.tasks.filter((x) => !!x.projectId).toArray(), []) ?? []
  const list = projects.filter((p) => (tab === 'archive' ? p.archived : !p.archived))

  async function add() {
    const id = uid()
    await db.projects.add({
      id, name: t('projects.add'), type: 'project', status: 'idea', color: PROJECT_COLORS[projects.length % PROJECT_COLORS.length],
      links: [], order: Date.now(), createdAt: todayISO(),
    })
    nav(`/project/${id}?new=1`)
  }

  return (
    <div>
      <Segmented value={tab} onChange={setTab} options={[{ value: 'active', label: t('projects.active') }, { value: 'archive', label: t('projects.archive') }]} />
      <div className="stack" style={{ marginTop: 14 }}>
        {list.length === 0 && <div className="card empty">{tab === 'active' ? t('projects.empty') : t('projects.archiveEmpty')}</div>}
        {list.map((p) => <ProjectCard key={p.id} p={p} tasks={tasks.filter((x) => x.projectId === p.id)} />)}
        {tab === 'active' && <button className="btn block" onClick={add}><Icon name="plus" size={20} /> {t('projects.add')}</button>}
      </div>
    </div>
  )
}

function ProjectCard({ p, tasks }: { p: Project; tasks: Task[] }) {
  const { t } = useTranslation()
  const s = useSettings()
  const nav = useNavigate()
  const pr = projectProgress(tasks)
  const next = tasks.filter((x) => !x.done).sort((a, b) => (a.deadline ?? '9').localeCompare(b.deadline ?? '9'))[0]
  return (
    <button className="card project-card" style={{ borderLeftColor: p.color }} onClick={() => nav(`/project/${p.id}`)}>
      <div className="spread">
        <div style={{ fontWeight: 700, fontSize: 18 }}>{p.name}</div>
        <span className="badge" style={{ color: p.color, borderColor: p.color }}>{t(`projects.types.${p.type}`)}</span>
      </div>
      <div className="row small muted" style={{ marginTop: 4, gap: 10 }}>
        <span>{t(`projects.statuses.${p.status}`)}</span>
        {p.deadline && <span>⏳ {fmt(p.deadline, s.lang, 'd MMM')}</span>}
        {tasks.length > 0 && <span>{t('projects.tasksDone', { done: tasks.filter((x) => x.done).length, total: tasks.length })}</span>}
      </div>
      {tasks.length > 0 && <div style={{ marginTop: 10 }}><ProgressBar value={pr} /></div>}
      {next && <div className="small" style={{ marginTop: 10 }}>→ {next.title}</div>}
    </button>
  )
}
