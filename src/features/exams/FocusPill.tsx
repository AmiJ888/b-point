/* Маленькая плашка «⏱ 12:34» над таб-баром, пока идёт фокус-сессия на другом экране.
   Также досчитывает фазы и записывает сессию, даже если экран таймера закрыт. */
import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { advance, chime, remaining, useFocusTimer } from './focusTimer'

export function FocusPill() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const loc = useLocation()
  const { state } = useFocusTimer()

  useEffect(() => {
    if (state?.running && remaining(state) <= 0) advance(state).then((c) => c && chime())
  })

  if (!state || loc.pathname === '/focus' || /^\/journal\/./.test(loc.pathname)) return null
  const left = remaining(state)
  const label = state.phase === 'break' ? t('exams.break') : state.phase === 'work' ? t('exams.work') : t('exams.breakDone')
  return (
    <button className="focus-pill" onClick={() => nav('/focus')}>
      <span className={state.phase === 'break' ? 'blue' : 'pink'}>●</span>
      {label}
      {(state.phase === 'work' || state.phase === 'break') && <span>{String(Math.floor(left / 60)).padStart(2, '0')}:{String(Math.floor(left % 60)).padStart(2, '0')}</span>}
    </button>
  )
}
