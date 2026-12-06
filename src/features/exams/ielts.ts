/* Подсчёт общего балла. SAT — сумма двух секций (400–1600).
   IELTS — среднее 4 секций, округление по правилам IELTS:
   .25 → вверх до .5, .75 → вверх до целого. */
import type { ExamId } from '../../db/types'

export const MOCK_SECTIONS: Record<ExamId, { name: string; min: number; max: number; step: number }[]> = {
  sat: [
    { name: 'Reading & Writing', min: 200, max: 800, step: 10 },
    { name: 'Math', min: 200, max: 800, step: 10 },
  ],
  ielts: ['Listening', 'Reading', 'Writing', 'Speaking'].map((name) => ({ name, min: 0, max: 9, step: 0.5 })),
}

export function totalScore(examId: ExamId, sections: Record<string, number>): number {
  const vals = MOCK_SECTIONS[examId].map((s) => sections[s.name]).filter((v): v is number => v !== undefined)
  if (!vals.length) return 0
  if (examId === 'sat') return vals.reduce((a, b) => a + b, 0)
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length
  return Math.floor(avg * 4 + 0.0001) % 2 === 1 ? Math.ceil(avg * 2) / 2 : Math.round(avg * 2) / 2
}
