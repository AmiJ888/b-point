/* Базовые UI-компоненты: шапка экрана, прогресс, сегменты, шторка, логотип. */
import { useEffect, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from './Icon'

/** Заголовок экрана; с back — кнопка «Назад». */
export function Header({ title, back, right }: { title: string; back?: boolean; right?: ReactNode }) {
  const nav = useNavigate()
  const { t } = useTranslation()
  return (
    <div>
      {back && (
        <button className="btn ghost" style={{ paddingLeft: 0 }} onClick={() => nav(-1)}>
          <Icon name="back" size={22} /> {t('common.back')}
        </button>
      )}
      <div className="spread">
        <h1 className="screen-title">{title}</h1>
        {right}
      </div>
    </div>
  )
}

export function ProgressBar({ value, blue }: { value: number; blue?: boolean }) {
  const pct = Math.max(0, Math.min(1, value)) * 100
  return (
    <div className={'progress' + (blue ? ' blue' : '')}>
      <div style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Segmented<V extends string>({ value, options, onChange }: {
  value: V
  options: { value: V; label: string }[]
  onChange: (v: V) => void
}) {
  return (
    <div className="segmented" role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={o.value === value}
          className={o.value === value ? 'active' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Нижняя шторка (модальное окно в стиле iOS). */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  // Пока шторка открыта — фон не прокручивается.
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [open])
  if (!open) return null
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="sheet-handle" />
        {title && <div className="sheet-title">{title}</div>}
        {children}
      </div>
    </div>
  )
}

export function Logo({ size = 64 }: { size?: number }) {
  return (
    <img src={`${import.meta.env.BASE_URL}icons/logo.svg`} width={size} height={size} alt=""
      style={{ borderRadius: size * 0.24, display: 'block', boxShadow: '0 0 0 1px var(--border)' }} />
  )
}

/** Заглушка для разделов будущих этапов. */
export function ComingSoon() {
  const { t } = useTranslation()
  return <div className="card empty">{t('common.comingSoon')}</div>
}
