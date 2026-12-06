/* ==========================================================
   Бэкап: экспорт всех таблиц (включая фото — они хранятся как dataURL)
   в один JSON-файл и восстановление из него.
   ========================================================== */
import { db } from './db'

const APP = 'b-point'
const FORMAT = 1

export interface BackupFile {
  app: typeof APP
  format: number
  exportedAt: string
  tables: Record<string, unknown[]>
}

/** Собрать бэкап и отдать файл: «Поделиться» (iPhone) или скачивание. */
export async function exportBackup(): Promise<void> {
  const tables: Record<string, unknown[]> = {}
  for (const t of db.tables) tables[t.name] = await t.toArray()
  const now = new Date().toISOString()
  const data: BackupFile = { app: APP, format: FORMAT, exportedAt: now, tables }
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' })
  const name = `b-point-backup-${now.slice(0, 10)}.json`
  const file = new File([blob], name, { type: 'application/json' })

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name })
    } catch (e) {
      if ((e as Error).name === 'AbortError') return // пользователь закрыл меню — бэкап не сохранён
      throw e
    }
  } else {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
  await db.settings.update('main', { lastBackup: now })
}

/** Прочитать и проверить файл бэкапа. */
export async function readBackup(file: File): Promise<BackupFile> {
  const data = JSON.parse(await file.text()) as BackupFile
  if (data?.app !== APP || typeof data.tables !== 'object') throw new Error('not a b-point backup')
  return data
}

/** Заменить все данные данными из бэкапа (одной транзакцией — либо всё, либо ничего). */
export async function restoreBackup(data: BackupFile) {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) {
      await t.clear()
      const rows = data.tables[t.name]
      if (Array.isArray(rows) && rows.length) await t.bulkAdd(rows)
    }
  })
}

/** Полный сброс: очищаем все таблицы (стартовые данные создадутся заново). */
export async function resetAll() {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) await t.clear()
  })
}
