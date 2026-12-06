/* Базовые UI-компоненты: шапка экрана, прогресс, сегменты, шторка, логотип. */
import { useEffect, useRef, useState, type ReactNode } from 'react'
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

/**
 * Нижняя шторка (модальное окно в стиле iOS).
 * Закрыть можно: кнопкой ✕, тапом по тёмному фону сверху или свайпом вниз за шапку.
 */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  const { t } = useTranslation()
  const [dy, setDy] = useState(0)
  const startY = useRef<number | null>(null)

  // Пока шторка открыта — фон не прокручивается.
  useEffect(() => {
    if (!open) return
    setDy(0)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [open])
  if (!open) return null

  // Свайп вниз за шапку: тянется за пальцем, больше 90px — закрываем.
  const onTouchStart = (e: React.TouchEvent) => { startY.current = e.touches[0].clientY }
  const onTouchMove = (e: React.TouchEvent) => {
    if (startY.current !== null) setDy(Math.max(0, e.touches[0].clientY - startY.current))
  }
  const onTouchEnd = () => {
    if (dy > 90) onClose()
    else setDy(0)
    startY.current = null
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true"
        style={dy ? { transform: `translateY(${dy}px)`, transition: 'none' } : undefined}>
        <div className="sheet-head" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
          <div className="sheet-handle" />
          <div className="sheet-title-row">
            <div className="sheet-title">{title ?? ''}</div>
            <button className="sheet-close" onClick={onClose} aria-label={t('common.close')}><Icon name="close" size={18} stroke={2.4} /></button>
          </div>
        </div>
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
