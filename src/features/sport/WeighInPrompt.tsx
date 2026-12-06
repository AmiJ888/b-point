/* ==========================================================
   Воскресное взвешивание.
   Воскресенье и вес ещё не внесён → окно при открытии приложения
   (можно отложить на 3 часа). Пропустила воскресенье → в понедельник
   мягкое напоминание, которое можно закрыть.
   ========================================================== */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { db, kvGet, kvSet } from '../../db/db'
import { addDaysISO, fromISO, todayISO } from '../../lib/dates'
import { WeightSheet } from './WeightSheet'
import { reviewWeek } from '../reflection/WeeklyReview'

type Mode = 'sunday' | 'monday' | null

export function WeighInPrompt() {
  const { t } = useTranslation()
  const [mode, setMode] = useState<Mode>(null)
  const nav = useNavigate()

  useEffect(() => {
    async function check() {
      const today = todayISO()
      const dow = fromISO(today).getDay()
      if (dow === 0) {
        const snooze = await kvGet<string>('weighSnoozeUntil', '')
        if (!(await db.weights.get(today)) && (!snooze || new Date(snooze) < new Date())) setMode('sunday')
      } else if (dow === 1) {
        const sunday = addDaysISO(today, -1)
        const dismissed = await kvGet<string>('mondayWeighDismissed', '')
        if (dismissed !== today && !(await db.weights.get(sunday)) && !(await db.weights.get(today))) setMode('monday')
      }
    }
    check()
    // Проверяем и когда приложение снова открывают из фона.
    const onVisible = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  const later = async () => {
    if (mode === 'sunday') await kvSet('weighSnoozeUntil', new Date(Date.now() + 3 * 3600_000).toISOString())
    else await kvSet('mondayWeighDismissed', todayISO())
    setMode(null)
  }

  return (
    <WeightSheet
      open={mode !== null}
      title={mode === 'sunday' ? t('sport.weighTitle') : t('sport.mondayTitle')}
      text={mode === 'sunday' ? t('sport.weighText') : t('sport.mondayText')}
      onClose={async () => {
        // Взвешивание запускает воскресный обзор недели.
        const wasSunday = mode === 'sunday'
        setMode(null)
        if (wasSunday && !(await db.weeklyReviews.get(reviewWeek()))) nav('/review')
      }}
      onLater={later}
      laterLabel={mode === 'monday' ? t('sport.dismiss') : undefined}
    />
  )
}
