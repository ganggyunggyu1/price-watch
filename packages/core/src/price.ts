import type { Benefit, Observation } from './types'
export const total = ({ price, shipping }: Observation) => price + shipping
export const checkout = (price: number, shipping: number, perks: Benefit[], now: number) => {
  const discount = perks.reduce(
    (sum, { minimum = 0, expiresAt = Infinity, amount = 0, percent = 0, cap = Infinity }) => {
      if (price < minimum || now >= expiresAt) return sum
      return sum + Math.min(cap, amount + Math.floor((price * percent) / 100))
    },
    0
  )
  return Math.max(0, price + shipping - discount)
}
