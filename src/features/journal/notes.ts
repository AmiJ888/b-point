/* Дневник: вспомогательные функции. Текст записи: первая строка — заголовок. */
import { db, uid } from '../../db/db'
import type { Note } from '../../db/types'
import { todayISO } from '../../lib/dates'

export function splitNote(text: string) {
  const i = text.indexOf('\n')
  return i === -1 ? { title: text, body: '' } : { title: text.slice(0, i), body: text.slice(i + 1) }
}

/** Новая пустая запись на сегодня; возвращает её id. */
export async function createNote(): Promise<string> {
  const now = new Date().toISOString()
  const id = uid()
  await db.notes.add({ id, date: todayISO(), createdAt: now, updatedAt: now, text: '' })
  return id
}

/** Запись дня: последняя запись за сегодня или новая. */
export async function todaysNoteId(): Promise<string> {
  const list = await db.notes.where('date').equals(todayISO()).sortBy('createdAt')
  return list.length ? list[list.length - 1].id : createNote()
}

export const isEmptyNote = (n: Note) => !n.text.trim() && !n.photos?.length && !n.mood
