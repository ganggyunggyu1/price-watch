import type { Item, ItemList, Offer, parseLink } from '@price-watch/core'
import { api } from '../../shared'
export type Link = NonNullable<ReturnType<typeof parseLink>> & { price?: number; inStock?: boolean }
export const save = async (link: Link, items: ItemList, form: FormData) => {
  const { url, auto, productId } = link
  const mall = String(form.get('mall')).trim()
  const name = String(form.get('name')).trim()
  const target = Number(form.get('target'))
  const price = form.get('price')
  const owner = items.find((i) => i.offers.some((o) => o.url === url))
  const existing = owner?.offers.find((o) => o.url === url)
  const selected = Number(form.get('item'))
  const id = owner?.id || selected || (await api.post<Item>('/items', { name, target })).data.id
  const offer =
    existing ??
    (
      await api.post<Offer>('/items/' + id + '/offers', {
        mall,
        url,
        productId: productId ?? undefined,
        source: auto ? 'page' : 'manual'
      })
    ).data
  if (owner || selected) await api.patch('/items/' + id, { target })
  if (price) await api.post('/offers/' + offer.id + '/prices', { price: Number(price), source: 'manual' })
}
