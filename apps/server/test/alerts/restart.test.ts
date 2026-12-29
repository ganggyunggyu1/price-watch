import { mkdtempSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { DAY, dayStart } from '@price-watch/core'
import { monitoring, openDb, records, watch } from '../../src/db'
import { flushAlerts, startAlerts } from '../../src/alerts'
import { loadKeys, type Send } from '../../src/push'
import { pushRoutes } from '../../src/routes/push'

it('키 권한 600, 구독 추가·삭제와 404·410 정리, 일부 실패 후 재시작을 확인해요', async () => {
  const dir = mkdtempSync(join(import.meta.dirname, 'test-'))
  const path = join(dir, 'price.db')
  const file = join(dir, 'vapid.json')
  let db = openDb(path)
  try {
    const keys = loadKeys(file)
    expect(loadKeys(file).publicKey === keys.publicKey).toBe(true)
    expect(statSync(file).mode & 0o777).toBe(0o600)
    const sent: string[] = []
    let retry = true
    const send: Send = async ({ endpoint }) => {
      const code = Number(new URL(endpoint).pathname.slice(1))
      if (code === 404 || code === 410 || (code === 503 && retry)) throw { statusCode: code }
      sent.push(endpoint)
    }
    const api = pushRoutes(db, keys, send)
    expect(Object.keys(await (await api.request('/key')).json())).toEqual(['publicKey'])
    const sub = (code: number, method = 'POST') =>
      api.request('/subscribe', {
        method,
        body: JSON.stringify({
          endpoint: 'https://push.example/' + code,
          keys: { auth: 'a'.repeat(22), p256dh: keys.publicKey }
        })
      })
    for (const code of [200, 200, 201, 404, 410]) expect((await sub(code)).ok).toBe(true)
    await sub(201, 'DELETE')
    expect((await api.request('/test', { method: 'POST' })).ok).toBe(true)
    expect(monitoring(db).subscriptions()).toHaveLength(1)
    await sub(503)
    records(db).insert('items', { name: '니트', target: 40000 })
    records(db).insert('offers', { itemId: 1, mall: '몰', source: 'page', shipping: 0 })
    watch(db).observe(1, { price: 39000 }, 1)
    await flushAlerts(db, send)
    expect(records(db).get('alerts', 1)?.sentAt).toBeNull()
    db.close()
    db = openDb(path)
    retry = false
    await startAlerts(db, send)()
    db.close()
    db = openDb(path)
    await flushAlerts(db, send)
    expect(sent.map((url) => url.slice(-3))).toEqual(['200', '200', '503'])
    expect(records(db).get('alerts', 1)?.sentAt).toBeGreaterThan(0)
  } finally {
    db.close()
    rmSync(dir, { recursive: true })
  }
})
it('연속 3회 실패한 같은 몰은 한국 날짜마다 한 번 보내고 복구되면 멈춰요', async () => {
  const db = openDb(':memory:')
  const send = vi.fn<Send>().mockResolvedValue()
  const { insert } = records(db)
  const { check, subscribe } = monitoring(db)
  subscribe({ endpoint: 'https://push.example', keys: {} })
  insert('items', { name: '니트' })
  let now = dayStart(DAY) + DAY - 1
  const tick = () => flushAlerts(db, send, () => now)
  for (const id of [1, 2]) {
    insert('offers', { itemId: 1, mall: '몰' })
    for (let i = 2; i > 0; i--) check(id, now - i, 1, '오류')
  }
  await tick()
  expect(send).not.toHaveBeenCalled()
  for (const id of [1, 2]) check(id, now, 1, '오류')
  await tick()
  await tick()
  expect(send).toHaveBeenCalledTimes(1)
  expect(send.mock.calls[0][1].body).toBe('가격을 못 읽고 있어요')
  now++
  await tick()
  for (const id of [1, 2]) check(id, now, 1)
  now += DAY
  await tick()
  expect(send).toHaveBeenCalledTimes(2)
  db.close()
})
