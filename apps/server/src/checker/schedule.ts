import type { Offer } from '@price-watch/core'
import type { DatabaseSync } from 'node:sqlite'
import { records } from '../db'
import { resolveMall } from '../malls'
const HOUR = 3600000
const RETRIES = [60000, 300000]
export const schedule = (db: DatabaseSync) => {
  const { get, list } = records(db)
  const recent = db.prepare('SELECT at,ok FROM checks WHERE offerId=? ORDER BY id DESC LIMIT 3')
  const payment = db.prepare(
    "SELECT payment FROM prices WHERE offerId=? AND source='page' ORDER BY id DESC LIMIT 1"
  )
  const failures = (id: number) => {
    const rows = recent.all(id)
    const success = rows.findIndex((row) => row.ok)
    return { count: success === -1 ? rows.length : success, last: rows.length ? Number(rows[0].at) : null }
  }
  const due = (offer: Offer, target: number | null, { count, last }: ReturnType<typeof failures>) => {
    const { id, checkedAt, decision, intervalMs } = offer
    if (count > 2) return Infinity
    if (count) return last! + RETRIES[count - 1]
    if (decision.status === 'pending') return decision.retryAt!
    if (checkedAt === null) return -Infinity
    const amount = Number(payment.get(id)?.payment)
    const near = target !== null && amount * 10 <= target * 11
    return checkedAt + (near ? HOUR : (intervalMs ?? 6 * HOUR))
  }
  const next = (now: number, blocked: Map<string, number>) => {
    const jobs = []
    for (const offer of list('offers')) {
      if (offer.source !== 'page' || offer.decision.status === 'review') continue
      const mall = resolveMall(offer.url)
      if (!mall) continue
      const item = get('items', offer.itemId)
      if (!item || item.purchasedAt !== null) continue
      const state = failures(offer.id)
      const { last } = state
      if (last !== null) blocked.set(mall.key, Math.max(blocked.get(mall.key) ?? 0, last + 10000))
      const at = due(offer, item.target, state)
      if (at <= now) jobs.push({ offer, mall, at })
    }
    return jobs.sort((a, b) => a.at - b.at)
  }
  return { next, isStopped: (id: number) => failures(id).count === 3 }
}
