/* ==========================================================
   Глобальное состояние: настройки приложения.
   Данные живут в IndexedDB; useLiveQuery автоматически
   перерисовывает экран, когда данные меняются.
   ========================================================== */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, requestPersistence } from '../db/db'
import { ensureSeed } from '../db/seed'
import type { Settings } from '../db/types'
import { setLanguage } from '../i18n'

const SettingsCtx = createContext<Settings | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const settings = useLiveQuery(() => db.settings.get('main'), [])

  // Первый запуск: создаём стартовые данные.
  useEffect(() => {
    ensureSeed().then(() => setReady(true))
    requestPersistence()
  }, [])

  // Язык интерфейса всегда следует за настройками.
  useEffect(() => {
    if (settings) setLanguage(settings.lang)
  }, [settings?.lang])

  if (!ready || !settings) return <div className="boot" />
  return <SettingsCtx.Provider value={settings}>{children}</SettingsCtx.Provider>
}

/** Текущие настройки (всегда загружены внутри AppProvider). */
export function useSettings(): Settings {
  const s = useContext(SettingsCtx)
  if (!s) throw new Error('useSettings вне AppProvider')
  return s
}

export function updateSettings(patch: Partial<Settings>) {
  return db.settings.update('main', patch)
}
