import { expect, it } from 'vitest'
import { DAY } from '@price-watch/core'
import { openDb, monitoring, records, watch } from '../src/db'
import { createApp } from '../src/app'
it('급락 재확인과 상품 변경 상태가 DB에 남고 판정 중인 값은 그래프에서 빠져요', () => {
  const db = openDb(':memory:')
  const { insert } = records(db)
  const { observe, detail } = watch(db)
  insert('items', { name: 'TV', target: 500 })
  insert('offers', { itemId: 1, mall: 'A', source: 'page', shipping: 0, name: 'TV' })
  observe(1, { price: 1000 }, 0)
  expect(observe(1, { price: 500 }, 1)?.decision.retryAt).toBe(600001)
  observe(1, { price: 500 }, 600000)
  expect(detail(1, 600000)?.offers[0].prices).toHaveLength(1)
  expect(observe(1, { price: 500 }, 600001)?.decision.rules).toEqual(['target'])
  observe(1, { price: 450, name: '다른 상품' }, 600002)
  expect(observe(1, { price: 450 }, 600003)?.decision.status).toBe('review')
  expect(detail(1, 600003)?.offers[0].prices).toHaveLength(2)
  const log = monitoring(db)
  expect(log.checks(1)).toHaveLength(6)
  log.check(1, 31 * DAY, 500, '시간 초과')
  expect(log.checks(1)).toHaveLength(1)
  log.subscribe({ endpoint: 'https://test.invalid', keys: { auth: 'example' } })
  expect(log.subscriptions()).toHaveLength(1)
  db.close()
})
it('잘못된 입력과 없는 물건을 구분하고 혜택과 물건을 수정하고 지워요', async () => {
  const db = openDb(':memory:')
  const app = createApp(db)
  const call = (method: string, path: string, value?: unknown) =>
    app.request('/api/' + path, { method, body: JSON.stringify(value) })
  expect((await call('POST', 'items', { name: '책', target: -1 })).status).toBe(400)
  expect((await call('GET', 'items/99')).status).toBe(404)
  expect((await call('POST', 'items', { name: '책' })).status).toBe(201)
  expect((await call('PATCH', 'items/1', { target: 950 })).status).toBe(200)
  expect((await call('POST', 'perks', { mall: 'A', kind: 'coupon', amount: 50 })).status).toBe(201)
  expect((await call('PATCH', 'perks/1', { amount: 100 })).status).toBe(200)
  await call('POST', 'items/1/offers', { mall: 'A', url: 'https://example.com' })
  await call('POST', 'offers/1/prices', { price: 1000 })
  expect(watch(db).detail(1, Date.now())?.alerts[0].amount).toBe(900)
  for (const path of ['items', 'perks']) {
    expect((await call('DELETE', path + '/1')).status).toBe(204)
    expect(await (await call('GET', path)).json()).toEqual([])
  }
  db.close()
})
