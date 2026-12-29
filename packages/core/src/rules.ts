import { automatic, baseline, DAY, dayStart } from './baseline'
import { total } from './price'
import type { Context, Decision, Rule } from './types'
const IDENTITY = ['name', 'option', 'quantity'] as const
export const evaluate = (context: Context, now: number): Decision => {
  const { current, history, identity, pending, review, disabled, target, dropPercent, misses } = context
  const reasons: string[] = []
  const rules: Rule[] = []
  const result: Decision = { status: 'ok', rules, reasons }
  if (
    review ||
    IDENTITY.some((key) => identity?.[key] != null && current[key] != null && identity[key] !== current[key])
  )
    return { status: 'review', rules, reasons: ['같은 상품인지 봐 주세요'] }
  const value = total(current)
  const auto = current.source !== 'manual'
  const previous = history.filter((row) => row.at <= now && (row.source !== 'manual') === auto).at(-1)
  if (previous && Math.abs(value - total(previous)) * 100 > total(previous) * 30) {
    const candidate =
      pending && pending.price === current.price && pending.shipping === current.shipping ? pending : current
    const retryAt = candidate.at + 600000
    if (now < retryAt)
      return { status: 'pending', rules, reasons: ['10분 뒤 다시 확인해요'], pending: candidate, retryAt }
  }
  if (!current.inStock) return { ...result, reasons: ['품절이에요'] }
  const add = (rule: Rule, reason: string) => {
    if (!disabled.includes(rule)) {
      rules.push(rule)
      reasons.push(reason)
    }
  }
  if (target !== null && current.payment <= target)
    add('target', `목표가에 닿음 · 결제 금액 ${current.payment}원, 목표 ${target}원`)
  if (misses >= 2) add('restock', '두 번 연속 품절된 뒤 다시 입고됐어요')
  if (!auto) return result
  const { days, median, low } = baseline(history, now)
  const rows = automatic(history, now)
  if (median === null || low === null) return { ...result, reasons: [...reasons, '기록 1일째'] }
  if (
    value <= median &&
    rows.some((row) => row.at >= now - 14 * DAY && row.inStock && total(row) * 100 > median * 105)
  )
    reasons.push('올렸다 내린 값')
  if (days <= 14) {
    const today = rows.some((row) => row.inStock && row.at >= dayStart(now))
    return { ...result, reasons: [...reasons, `기록 ${today ? days : days + 1}일째`] }
  }
  if (value * 100 <= low * 99 && value < low) add('low', `90일 최저 ${low}원보다 1% 이상 낮아요`)
  if (value * 100 <= median * (100 - dropPercent) && value * 100 <= low * 105 && value < median)
    add('drop', `평소 ${median}원보다 ${dropPercent}% 이상 저렴해요`)
  return result
}
