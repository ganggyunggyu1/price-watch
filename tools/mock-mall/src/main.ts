import { serve } from '@hono/node-server'
import { Hono, type Context } from 'hono'
import { html, raw } from 'hono/html'
import { z } from 'zod'
const app = new Hono()
const schema = z.strictObject({
  name: z.string().trim().min(1),
  price: z.int().nonnegative(),
  inStock: z.boolean()
})
let product = { name: '테스트 모니터', price: 139000, inStock: true }
const setProduct = async (c: Context) => {
  const parsed = schema.partial().safeParse(await c.req.json().catch(() => null))
  if (!parsed.success || !Object.keys(parsed.data).length)
    return c.json({ error: '변경할 값을 확인해 주세요' }, 400)
  product = { ...product, ...parsed.data }
  return c.json(product)
}
const page = (structured: boolean) => (c: Context) => {
  const { name, price, inStock } = product
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    offers: {
      '@type': 'Offer',
      price,
      priceCurrency: 'KRW',
      availability: 'https://schema.org/' + (inStock ? 'InStock' : 'OutOfStock')
    }
  }
  const script = structured
    ? html`<script type="application/ld+json">
        ${raw(JSON.stringify(data).replaceAll('<', '\\u003c'))}
      </script>`
    : ''
  return c.html(
    html`<!doctype html>
      <html lang="ko">
        <head>
          <meta charset="utf-8" />
          <title>${name}</title>
          ${script}
        </head>
        <body>
          <h1>${name}</h1>
          <p>판매가 <strong class="price">${price.toLocaleString('ko-KR')}원</strong></p>
          <p class="stock">${inStock ? '판매 중' : '품절'}</p>
        </body>
      </html>`
  )
}
app.get('/jsonld', page(true))
app.get('/body', page(false))
app.post('/set', setProduct)
serve({ fetch: app.fetch, hostname: '127.0.0.1', port: 5711 })
