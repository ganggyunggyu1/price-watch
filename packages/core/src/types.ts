export type Rule = 'target' | 'low' | 'drop' | 'restock'
export type Source = 'page' | 'api' | 'danawa' | 'manual'
export type Identity = { name?: string; option?: string; quantity?: number }
export type Benefit = {
  mall: string
  kind: 'card' | 'coupon' | 'membership'
  amount?: number
  percent?: number
  minimum?: number
  cap?: number
  expiresAt?: number
}
export type Perk = Benefit & { id: number }
export type Item = {
  id: number
  name: string
  target: number | null
  dropPercent: number
  disabled: Rule[]
  purchasedAt: number | null
  paid: number | null
}
export type PriceInput = Identity & {
  price: number
  shipping?: number
  inStock?: boolean
  source?: Source
  listPrice?: number
  discountRate?: number
}
export type Observation = PriceInput & {
  at: number
  payment: number
  shipping: number
  inStock: boolean
  source: Source
}
export type Decision = {
  status: 'ok' | 'pending' | 'review'
  rules: Rule[]
  reasons: string[]
  pending?: Observation
  retryAt?: number
}
export type Context = Pick<Item, 'target' | 'dropPercent' | 'disabled'> & {
  current: Observation
  history: Observation[]
  misses: number
  identity?: Identity
  pending?: Observation
  review?: boolean
}
export type OfferInput = Identity & {
  mall: string
  url: string
  productId?: string
  source: Source
  shipping: number
  intervalMs: number
}
export type Offer = OfferInput & {
  id: number
  itemId: number
  misses: number
  checkedAt: number | null
  decision: Decision
}
export type Alert = {
  id: number
  itemId: number
  offerId: number
  rules: Rule[]
  amount: number
  reasons: string[]
  createdAt: number
  sentAt: number | null
  openedAt: number | null
  rearmedAt: number | null
}
export type Stats = { days: number; median: number | null; low: number | null; high: number | null }
export type OfferDetail = Offer & { prices: Observation[]; stats: Stats }
export type ItemDetail = Item & { offers: OfferDetail[]; alerts: Alert[] }
export type ItemList = ItemDetail[]
export type PerkList = Perk[]
export type Health = { ok: true }
export type ApiError = { error: string }
