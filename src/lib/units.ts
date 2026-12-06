/* Пересчёт единиц. В базе всегда кг и см. */
import type { Settings } from '../db/types'

const LB = 2.20462
const IN = 0.393701
const r1 = (n: number) => Math.round(n * 10) / 10

export const showWeight = (kg: number, s: Settings) => r1(s.weightUnit === 'lb' ? kg * LB : kg)
export const parseWeight = (v: number, s: Settings) => (s.weightUnit === 'lb' ? v / LB : v)
export const showLength = (cm: number, s: Settings) => r1(s.lengthUnit === 'in' ? cm * IN : cm)
export const parseLength = (v: number, s: Settings) => (s.lengthUnit === 'in' ? v / IN : v)

/** Число из поля ввода (понимает и запятую). */
export const num = (v: string) => {
  const n = parseFloat(v.replace(',', '.'))
  return isNaN(n) ? undefined : n
}
