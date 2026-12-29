import { z } from 'zod'
const text = z.string().trim().min(1)
const money = z.int().min(0).max(1000000000000)
const percent = z.int().min(1).max(100)
const source = z.enum(['page', 'api', 'manual', 'danawa'])
const identity = {
  name: text.optional(),
  option: z.string().optional(),
  quantity: z.int().positive().optional()
}
export const idSchema = z.coerce.number().int().positive().safe()
export const itemSchema = z.strictObject({
  name: text,
  target: money.nullable().optional(),
  dropPercent: percent.optional(),
  paid: money.nullable().optional(),
  purchasedAt: z.int().nonnegative().nullable().optional(),
  disabled: z.array(z.enum(['target', 'low', 'drop', 'restock'])).optional()
})
export const offerSchema = z.strictObject({
  ...identity,
  mall: text,
  url: z.httpUrl(),
  productId: text.optional(),
  source: source.default('manual'),
  shipping: money.default(0),
  intervalMs: z.int().positive().default(21600000)
})
export const priceSchema = z.strictObject({
  ...identity,
  price: money,
  shipping: money.optional(),
  source: source.optional(),
  inStock: z.boolean().optional(),
  listPrice: money.optional(),
  discountRate: z.number().min(0).max(100).optional()
})
export const perkFields = z.strictObject({
  mall: text,
  kind: z.enum(['card', 'coupon', 'membership']),
  amount: money.optional(),
  percent: percent.optional(),
  minimum: money.optional(),
  cap: money.optional(),
  expiresAt: z.int().nonnegative().optional()
})
export const perkSchema = perkFields.refine(
  ({ amount, percent }) => (amount === undefined) !== (percent === undefined)
)
