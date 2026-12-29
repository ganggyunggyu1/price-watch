import type { Observation, Stats } from './types'
import { total } from './price'
export const DAY = 86400000
export const dayStart = (at: number) => Math.floor((at + 32400000) / DAY) * DAY - 32400000
export const automatic = (history: Observation[], now: number) =>
  history
    .filter(({ at, source }) => source !== 'manual' && at >= now - 90 * DAY && at <= now)
    .sort((a, b) => a.at - b.at)
export const daily = (rows: Observation[], now: number) => {
  const days = new Map<number, Map<number, number>>()
  for (const [index, row] of rows.entries()) {
    if (!row.inStock) continue
    const day = dayStart(row.at)
    const values = days.get(day) ?? new Map<number, number>()
    const prior = rows[index - 1]
    if (prior?.inStock && dayStart(prior.at) === day - DAY) {
      values.set(total(prior), row.at - day)
    }
    const end = Math.min(rows[index + 1]?.at ?? now, day + DAY, now)
    const value = total(row)
    values.set(value, (values.get(value) ?? 0) + end - row.at)
    days.set(day, values)
  }
  return [...days.values()].map((values) => [...values].sort((a, b) => b[1] - a[1])[0][0])
}
export const baseline = (history: Observation[], now: number): Stats => {
  const rows = automatic(history, now)
  const values = daily(rows, now).sort((a, b) => a - b)
  const days = values.length
  if (!days) return { days, median: null, low: null, high: null }
  const median = (values[Math.floor((days - 1) / 2)] + values[Math.floor(days / 2)]) / 2
  const prices = rows.filter((row) => row.inStock).map(total)
  return { days, median, low: Math.min(...prices), high: Math.max(...prices) }
}
