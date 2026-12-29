import type { PriceInput } from '@price-watch/core'
export type Product = Required<Pick<PriceInput, 'name' | 'price' | 'inStock'>>
export const clean = (value: string) => value.replace(/\s+/g, ' ').trim()
export const won = (value: unknown) => {
  const text = String(value).trim()
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)\s*원?$/.test(text)) throw Error('판매가 형식 오류')
  const amount = Number(text.replace(/[,원]/g, ''))
  if (!Number.isSafeInteger(amount)) throw Error('판매가 범위 오류')
  return amount
}
export const stock = (value: string) => {
  if (['구매하기', '판매 중', 'InStock'].includes(value)) return true
  if (['SOLD OUT', '판매종료', '품절', '일시품절', 'OutOfStock', 'SoldOut', 'Discontinued'].includes(value))
    return false
  throw Error('재고 확인 불가')
}
