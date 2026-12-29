import type { ItemDetail, OfferDetail } from '@price-watch/core'
export const won = (amount?: number | null) => (amount == null ? '—' : amount.toLocaleString('ko-KR') + '원')
export const date = (at: number, time = false) =>
  new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    month: 'numeric',
    day: 'numeric',
    ...(time ? { hour: '2-digit', minute: '2-digit', hour12: false } : {})
  }).format(at)
export const latest = ({ prices }: OfferDetail) => prices.at(-1)
export const available = (offer: OfferDetail) => latest(offer)?.inStock && offer.decision.status === 'ok'
export const cost = (offer: OfferDetail) => (available(offer) ? latest(offer)!.payment : Infinity)
export const ranked = ({ offers }: ItemDetail) => [...offers].sort((a, b) => cost(a) - cost(b))
export const reached = ({ target, offers }: ItemDetail) =>
  target != null && offers.some((o) => cost(o) <= target)
export const gap = (target: number | null, payment?: number) => {
  if (target === null) return '목표가 미설정'
  if (payment == null) return '목표 ' + won(target)
  return payment <= target ? '목표가에 닿았어요' : '목표까지 ' + won(payment - target)
}
export const change = (item: ItemDetail, payment?: number) => {
  const first = item.offers.flatMap((o) => o.prices).sort((a, b) => a.at - b.at)[0]?.payment
  if (!first || payment == null) return '—'
  const diff = Number(((payment / first - 1) * 100).toFixed(1))
  return (diff > 0 ? '+' : '') + diff + '%'
}
export const status = (offer: OfferDetail) =>
  offer.decision.status !== 'ok' ? offer.decision.reasons[0] : latest(offer) ? '품절' : '확인 전'
