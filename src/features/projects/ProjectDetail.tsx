/* ==========================================================
   Карточка проекта: тип, статус, цвет, даты, описание,
   задачи с дедлайнами (сразу попадают в календарь и на «Сегодня»),
   заметки, ссылки, архив. Всё сохраняется сразу.
   ========================================================== */
import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import type { Project, ProjectStatus, ProjectType, Task } from '../../db/types'
import { Header, ProgressBar } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { TaskList } from '../tasks/TaskList'
import { TaskSheet } from '../tasks/TaskSheet'
import { PROJECT_COLORS, projectProgress } from './ProjectsScreen'

export function ProjectDetail() {
  const { id = '' } = useParams()
  const isNew = useSearchParams()[0].get('new') === '1'
  const { t } = useTranslation()
  const nav = useNavigate()
  const p = useLiveQuery(() => db.projects.get(id), [id])
  const tasks = useLiveQuery(() => db.tasks.where('projectId').equals(id).toArray()
    .then((a) => a.sort((x, y) => Number(x.done) - Number(y.done) || (x.deadline ?? '9').localeCompare(y.deadline ?? '9'))), [id]) ?? []
  const [taskOpen, setTaskOpen] = useState(false)
  const [editTask, setEditTask] = useState<Task | undefined>()
  const [link, setLink] = useState('')
  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  const [desc, setDesc] = useState('')

  useEffect(() => {
    if (p) { setName(p.name); setNotes(p.notes ?? ''); setDesc(p.description ?? '') }
  }, [p?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!p) return <div className="screen" />
  const up = (patch: Partial<Project>) => db.projects.update(p.id, patch)
  const pr = projectProgress(tasks)

  async function addLink() {
    let l = link.trim()
    if (!l) return
    if (!/^https?:\/\//.test(l)) l = 'https://' + l
    await up({ links: [...p!.links, l] })
    setLink('')
  }
  async function remove() {
    if (!confirm(t('projects.deleteConfirm'))) return
    await db.transaction('rw', db.projects, db.tasks, async () => {
      await db.tasks.where('projectId').equals(p!.id).delete()
      await db.projects.delete(p!.id)
    })
    nav('/track/projects', { replace: true })
  }

  return (
    <div className="screen">
      <Header title="" back />
      <input className="note-title-input" value={name} onChange={(e) => { setName(e.target.value); up({ name: e.target.value }) }}
        style={{ color: p.color, textShadow: `0 0 14px ${p.color}66` }} autoFocus={isNew} onFocus={(e) => isNew && e.target.select()} />

      {/* Тип */}
      <div className="chips" style={{ marginTop: 6 }}>
        {(['project', 'work', 'program'] as ProjectType[]).map((ty) => (
          <button key={ty} className={'chip' + (p.type === ty ? ' active' : '')} onClick={() => up({ type: ty })}>{t(`projects.types.${ty}`)}</button>
        ))}
      </div>

      {/* Статус */}
      <div className="field" style={{ marginTop: 14 }}>
        <label>{t('projects.status')}</label>
        <div className="segmented">
          {(['idea', 'active', 'paused', 'done'] as ProjectStatus[]).map((st) => (
            <button key={st} className={p.status === st ? 'active' : ''} onClick={() => up({ status: st })} style={{ fontSize: 13 }}>{t(`projects.statuses.${st}`)}</button>
          ))}
        </div>
      </div>
      {p.status === 'done' && !p.archived && (
        <div className="card tight neon spread" style={{ marginTop: 10 }}>
          <span className="neon-text" style={{ fontWeight: 700 }}>{t('projects.done')}</span>
          <button className="btn" onClick={() => { up({ archived: true }); nav('/track/projects') }}>{t('projects.toArchive')}</button>
        </div>
      )}

      {/* Цвет */}
      <div className="row" style={{ marginTop: 14, gap: 8 }}>
        {PROJECT_COLORS.map((c) => (
          <button key={c} onClick={() => up({ color: c })} aria-label={c}
            style={{ width: 34, height: 34, borderRadius: 17, background: c, boxShadow: p.color === c ? `0 0 0 3px var(--bg), 0 0 0 5px ${c}, 0 0 12px ${c}` : undefined }} />
        ))}
      </div>

      {/* Даты */}
      <div className="row" style={{ marginTop: 14 }}>
        <div className="field grow"><label>{t('projects.start')}</label><input type="date" value={p.startDate ?? ''} onChange={(e) => up({ startDate: e.target.value || undefined })} /></div>
        <div className="field grow"><label>{t('projects.deadline')}</label><input type="date" value={p.deadline ?? ''} onChange={(e) => up({ deadline: e.target.value || undefined })} /></div>
      </div>

      <div className="field" style={{ marginTop: 12 }}>
        <label>{t('projects.description')}</label>
        <textarea value={desc} onChange={(e) => { setDesc(e.target.value); up({ description: e.target.value }) }} style={{ minHeight: 70 }} />
      </div>

      {/* Задачи */}
      <div className="spread">
        <div className="section-title">{t('projects.tasks')} {tasks.length > 0 && <span className="pink">{Math.round(pr * 100)}%</span>}</div>
        <button className="icon-btn pink" onClick={() => { setEditTask(undefined); setTaskOpen(true) }} aria-label={t('projects.addTask')}><Icon name="plus" size={22} /></button>
      </div>
      {tasks.length > 0 && <div style={{ marginBottom: 10 }}><ProgressBar value={pr} /></div>}
      {tasks.length ? <TaskList tasks={tasks} onEdit={(x) => { setEditTask(x); setTaskOpen(true) }} /> : <div className="card empty">{t('projects.noTasks')}</div>}

      {/* Заметки */}
      <div className="section-title">{t('projects.notes')}</div>
      <textarea value={notes} placeholder={t('projects.notesPlaceholder')} onChange={(e) => { setNotes(e.target.value); up({ notes: e.target.value }) }} style={{ minHeight: 110 }} />

      {/* Ссылки */}
      <div className="section-title">{t('projects.links')}</div>
      <div className="stack">
        {p.links.length > 0 && (
          <div className="list">
            {p.links.map((l, i) => (
              <div key={i} className="list-row">
                <a href={l} target="_blank" rel="noreferrer" className="grow blue" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.replace(/^https?:\/\//, '')}</a>
                <button className="icon-btn dim" onClick={() => up({ links: p.links.filter((_, k) => k !== i) })} aria-label={t('common.delete')}><Icon name="close" size={18} /></button>
              </div>
            ))}
          </div>
        )}
        <div className="row">
          <input type="url" inputMode="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" onKeyDown={(e) => e.key === 'Enter' && addLink()} />
          <button className="btn" onClick={addLink} aria-label={t('projects.addLink')}><Icon name="plus" /></button>
        </div>
      </div>

      <div className="stack" style={{ marginTop: 28 }}>
        <button className="btn block" onClick={() => { up({ archived: !p.archived }); nav('/track/projects') }}>
          {p.archived ? t('projects.fromArchive') : t('projects.toArchive')}
        </button>
        <button className="btn danger block" onClick={remove}>{t('common.delete')}</button>
      </div>

      <TaskSheet open={taskOpen} task={editTask} defaults={{ projectId: p.id, date: undefined }} onClose={() => setTaskOpen(false)} />
    </div>
  )
}
