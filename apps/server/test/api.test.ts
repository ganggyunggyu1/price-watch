import { it, expect } from 'vitest'
import { openDb } from '../src/db'
import { createApp } from '../src/app'
import type { ItemDetail } from '@price-watch/core'
it('두 몰 중 한 곳이 목표가에 닿으면 이유를 남기고 다시 받기까지 한 번만 알려요', async () => {
  const db = openDb(':memory:')
  let now = Date.UTC(2026, 11, 28, 14, 59)
  const app = createApp(db, () => now)
  const post = async (path: string, data: unknown) => {
    const response = await app.request('/api/' + path, { method: 'POST', body: JSON.stringify(data) })
    expect(response.ok).toBe(true)
    return response.json()
  }
  const detail = async () => (await (await app.request('/api/items/1')).json()) as ItemDetail
  await post('items', { name: '모니터', target: 90000 })
  for (const mall of ['a', 'b']) {
    await post('items/1/offers', { mall, url: 'https://' + mall + '.test' })
  }
  await post('offers/1/prices', { price: 100000 })
  await post('offers/2/prices', { price: 110000 })
  await post('offers/1/prices', { price: 90000 })
  await post('offers/2/prices', { price: 89000 })
  await post('offers/2/prices', { price: 89000 })
  const { offers, alerts } = await detail()
  expect(offers).toHaveLength(2)
  expect(offers[1].prices).toHaveLength(2)
  expect(alerts).toHaveLength(1)
  expect(alerts[0].reasons[0]).toContain('목표가에 닿음')
  await post('items/1/rearm', {})
  now += 60000
  await post('offers/2/prices', { price: 89000 })
  const next = await detail()
  expect(next.alerts).toHaveLength(2)
  expect(next.offers[1].prices).toHaveLength(3)
  db.close()
})
