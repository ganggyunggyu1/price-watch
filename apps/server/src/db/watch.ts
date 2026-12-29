import {
  baseline,
  checkout,
  dayStart,
  evaluate,
  type PriceInput,
  type ItemDetail,
  type Observation
} from '@price-watch/core'
import type { DatabaseSync } from 'node:sqlite'
import { records, transaction } from './records'
import { monitoring } from './monitoring'
const VALUES = ['price', 'payment', 'shipping', 'inStock', 'source', 'listPrice', 'discountRate'] as const
export const watch = (db: DatabaseSync) => {
  const { list, get, update, insert } = records(db)
  const detail = (id: number, now: number): ItemDetail | undefined => {
    const item = get('items', id)
    if (!item) return
    const offers = list('offers', 'itemId', id).map((offer) => {
      const prices = list('prices', 'offerId', offer.id)
      return { ...offer, prices, stats: baseline(prices, now) }
    })
    return { ...item, offers, alerts: list('alerts', 'itemId', id) }
  }
  const rearm = (id: number, now: number) =>
    transaction(db, () => {
      db.prepare('UPDATE alerts SET rearmedAt=? WHERE itemId=? AND rearmedAt IS NULL').run(now, id)
      return update('items', id, { disabled: [] })
    })
  const observe = (id: number, input: PriceInput, now: number, durationMs = 0) =>
    transaction(db, () => {
      const offer = get('offers', id)
      if (!offer) return
      const { itemId, mall, decision: prior, misses } = offer
      const item = get('items', itemId)!
      const history = list('prices', 'offerId', id)
      const perks = list('perks').filter((perk) => perk.mall === mall)
      const {
        price,
        shipping = offer.shipping,
        inStock = true,
        source = offer.source,
        name,
        option,
        quantity,
        ...meta
      } = input
      const payment = checkout(price, shipping, perks, now)
      const current: Observation = { price, shipping, inStock, source, at: now, payment, ...meta }
      const decision = evaluate(
        {
          ...item,
          current: { ...current, name, option, quantity },
          history,
          misses,
          identity: offer,
          pending: prior.pending,
          review: prior.status === 'review'
        },
        now
      )
      monitoring(db).check(id, now, durationMs)
      const state = { checkedAt: now, decision }
      if (decision.status !== 'ok') return update('offers', id, state)
      const last = history.at(-1)
      if (!last || dayStart(last.at) !== dayStart(now) || VALUES.some((key) => last[key] !== current[key]))
        insert('prices', { ...current, offerId: id })
      const { rules, reasons } = decision
      if (rules.length) {
        insert('alerts', { itemId, offerId: id, rules, reasons, amount: payment, createdAt: now })
        update('items', itemId, { disabled: [...item.disabled, ...rules] })
      }
      return update('offers', id, {
        ...state,
        shipping,
        misses: inStock ? 0 : misses + 1,
        ...(name !== undefined && { name }),
        ...(option !== undefined && { option }),
        ...(quantity !== undefined && { quantity })
      })
    })
  return { detail, rearm, observe }
}
