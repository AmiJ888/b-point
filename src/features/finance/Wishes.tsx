/* Хотелки (wishlist): что хочу, цена, ссылка, фото, насколько хочу, сколько уже жду. */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../../db/db'
import type { Wish } from '../../db/types'
import { useSettings } from '../../lib/store'
import { daysBetween, todayISO } from '../../lib/dates'
import { money } from '../../lib/money'
import { num } from '../../lib/units'
import { compressImage, pickImages } from '../../lib/image'
import { Sheet } from '../../components/ui'
import { Icon } from '../../components/Icon'

export function Wishes() {
  const { t } = useTranslation()
  const s = useSettings()
  const wishes = useLiveQuery(() => db.wishes.toArray(), []) ?? []
  const [edit, setEdit] = useState<Wish | undefined>()
  const [open, setOpen] = useState(false)
  const m = (n: number) => money(n, s.currency, s.lang)
  const today = todayISO()

  const active = wishes.filter((w) => !w.bought).sort((a, b) => b.priority - a.priority || a.createdAt.localeCompare(b.createdAt))
  const bought = wishes.filter((w) => w.bought)
  const total = active.reduce((a, w) => a + (w.price ?? 0), 0)

  async function toggleBought(w: Wish) {
    await db.wishes.update(w.id, { bought: !w.bought })
    // Купила — предлагаем сразу записать в траты.
    if (!w.bought && w.price && confirm(t('finance.wishToExpense'))) {
      await db.transactions.add({ id: uid(), type: 'expense', amount: w.price, categoryId: 'fc-shopping', date: today, note: w.name })
    }
  }

  const row = (w: Wish) => (
    <div key={w.id} className={'check-row' + (w.bought ? ' done' : '')}>
      <button className="icon-btn" onClick={() => toggleBought(w)} style={{ margin: -7 }} aria-pressed={!!w.bought}>
        <span className={'check' + (w.bought ? ' on' : '')}><Icon name="check" size={18} stroke={2.6} /></span>
      </button>
      {w.photo && <img src={w.photo} alt="" className="note-thumb" />}
      <button className="label" style={{ textAlign: 'left', minHeight: 44 }} onClick={() => { setEdit(w); setOpen(true) }}>
        <div style={{ fontWeight: 600 }}>{w.name}</div>
        <div className="small muted row" style={{ gap: 8 }}>
          <span className="pink">{'♥'.repeat(w.priority)}</span>
          {!w.bought && daysBetween(w.createdAt, today) > 0 && <span>{t('finance.wishWaited', { count: Math.max(0, daysBetween(w.createdAt, today)) })}</span>}
        </div>
      </button>
      {w.price ? <span style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{m(w.price)}</span> : null}
      {w.link && <a className="icon-btn blue" href={w.link} target="_blank" rel="noreferrer" aria-label="link"><Icon name="chevron" size={18} /></a>}
    </div>
  )

  return (
    <div>
      {active.length > 0 && <div className="card tight" style={{ marginBottom: 12 }}><span className="muted">{t('finance.wishesTotal', { sum: m(total) })}</span></div>}
      {active.length === 0 && <div className="card empty" style={{ marginBottom: 12 }}>{t('finance.wishesEmpty')}</div>}
      {active.length > 0 && <div className="list">{active.map(row)}</div>}
      <button className="btn block" style={{ marginTop: 12 }} onClick={() => { setEdit(undefined); setOpen(true) }}><Icon name="plus" size={20} /> {t('finance.wishNew')}</button>
      {bought.length > 0 && (
        <>
          <div className="section-title">{t('finance.boughtList')}</div>
          <div className="list" style={{ opacity: 0.7 }}>{bought.map(row)}</div>
        </>
      )}
      <WishSheet open={open} wish={edit} onClose={() => setOpen(false)} />
    </div>
  )
}

function WishSheet({ open, wish, onClose }: { open: boolean; wish?: Wish; onClose: () => void }) {
  const { t } = useTranslation()
  const s = useSettings()
  const levels = t('finance.priority', { returnObjects: true }) as string[]
  const [f, setF] = useState({ name: '', price: '', link: '', priority: 2 as 1 | 2 | 3, photo: undefined as string | undefined })
  useEffect(() => {
    if (open) setF({ name: wish?.name ?? '', price: wish?.price ? String(wish.price) : '', link: wish?.link ?? '', priority: wish?.priority ?? 2, photo: wish?.photo })
  }, [open, wish])

  async function photo() {
    const [file] = await pickImages(false)
    if (file) { const d = await compressImage(file, 600); setF((p) => ({ ...p, photo: d })) }
  }
  async function save() {
    if (!f.name.trim()) return
    let link = f.link.trim()
    if (link && !/^https?:\/\//.test(link)) link = 'https://' + link
    const data = { name: f.name.trim(), price: num(f.price), link: link || undefined, priority: f.priority, photo: f.photo }
    if (wish) await db.wishes.update(wish.id, data)
    else await db.wishes.add({ id: uid(), ...data, createdAt: todayISO() })
    onClose()
  }
  async function remove() {
    if (wish && confirm(t('finance.deleteWish'))) { await db.wishes.delete(wish.id); onClose() }
  }

  return (
    <Sheet open={open} onClose={onClose} title={wish ? t('common.edit') : t('finance.wishNew')}>
      <div className="stack">
        <div className="row">
          <button className="vb-card vb-add" style={{ width: 76, height: 76, aspectRatio: 'auto', flex: 'none' }} onClick={photo}>
            {f.photo ? <img src={f.photo} alt="" /> : <Icon name="image" />}
          </button>
          <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={t('finance.wishName')} autoFocus={!wish} />
        </div>
        <div className="row">
          <div className="field grow"><label>{t('finance.wishPrice')}, {s.currency}</label><input inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></div>
        </div>
        <div className="field"><label>{t('finance.wishLink')}</label><input type="url" inputMode="url" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="https://" /></div>
        <div className="field">
          <label>{t('finance.wishPriority')}</label>
          <div className="row">
            {([1, 2, 3] as const).map((p) => (
              <button key={p} className={'chip grow' + (f.priority === p ? ' active' : '')} style={{ justifyContent: 'center', minHeight: 44 }} onClick={() => setF({ ...f, priority: p })}>
                {'♥'.repeat(p)} {levels[p - 1]}
              </button>
            ))}
          </div>
        </div>
        <button className="btn primary block" disabled={!f.name.trim()} onClick={save}>{t('common.save')}</button>
        {wish && <button className="btn danger block" onClick={remove}>{t('common.delete')}</button>}
      </div>
    </Sheet>
  )
}
