/* Тепловая карта челленджа в стиле GitHub: колонки — недели, строки — дни (Пн…Вс).
   Чем больше привычек выполнено за день, тем ярче розовый. */
import { useTranslation } from 'react-i18next'
import type { Habit } from '../../db/types'
import { addDaysISO, daysBetween, todayISO, weekStartISO } from '../../lib/dates'
import { dayRatio } from '../../lib/habits'
import { useSettings } from '../../lib/store'

export function Heatmap({ habits, done }: { habits: Habit[]; done: Set<string> }) {
  const { t } = useTranslation()
  const s = useSettings()
  const today = todayISO()
  const first = weekStartISO(s.challengeStart)
  const weeks = Math.ceil((daysBetween(first, s.challengeEnd) + 1) / 7)
  const wd = t('weekdaysShort', { returnObjects: true }) as string[]

  const cell = (date: string) => {
    const inRange = date >= s.challengeStart && date <= s.challengeEnd
    if (!inRange) return { background: 'transparent' }
    if (date > today) return { background: 'var(--card-2)', opacity: 0.5 }
    const r = dayRatio(habits, done, date)
    if (r === null || r === 0) return { background: 'var(--card-2)', outline: date === today ? '1px solid var(--pink)' : undefined }
    return {
      background: `rgba(255, 45, 120, ${0.2 + r * 0.8})`,
      boxShadow: r === 1 ? 'var(--glow-sm)' : undefined,
      outline: date === today ? '1px solid #fff' : undefined,
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 3 }}>
        <div style={{ display: 'grid', gridTemplateRows: 'repeat(7, 1fr)', gap: 3, marginRight: 4 }}>
          {[1, 2, 3, 4, 5, 6, 0].map((d) => <div key={d} className="dim" style={{ fontSize: 9, lineHeight: '100%', display: 'flex', alignItems: 'center' }}>{d % 2 ? wd[d] : ''}</div>)}
        </div>
        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: `repeat(${weeks}, 1fr)`, gridAutoFlow: 'column', gridTemplateRows: 'repeat(7, 1fr)', gap: 3 }}>
          {Array.from({ length: weeks * 7 }, (_, i) => {
            const date = addDaysISO(first, i)
            return <div key={date} title={date} style={{ aspectRatio: '1', borderRadius: 3, ...cell(date) }} />
          })}
        </div>
      </div>
      <div className="row small dim" style={{ justifyContent: 'flex-end', marginTop: 8, gap: 4 }}>
        {t('habits.less')}
        {[0.2, 0.45, 0.7, 1].map((a) => <span key={a} style={{ width: 10, height: 10, borderRadius: 2, background: `rgba(255,45,120,${a})` }} />)}
        {t('habits.more')}
      </div>
    </div>
  )
}
