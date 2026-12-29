import type { DatabaseSync } from 'node:sqlite'
import { Hono, type Context } from 'hono'
import { z } from 'zod'
import { monitoring } from '../db'
import { deliver, loadKeys, sender } from '../push'

const endpointSchema = z.object({ endpoint: z.url({ protocol: /^https$/ }) })
const subscriptionSchema = endpointSchema.extend({
  keys: z.object({ auth: z.base64url().length(22), p256dh: z.base64url().length(87) })
})
const body = (c: Context) => c.req.json().catch(() => null)
export const pushRoutes = (db: DatabaseSync, keys = loadKeys(), send = sender(keys)) => {
  const api = new Hono()
  const { subscribe, unsubscribe, subscriptions } = monitoring(db)
  const key = (c: Context) => c.json({ publicKey: keys.publicKey })
  const add = async (c: Context) => {
    const parsed = subscriptionSchema.safeParse(await body(c))
    if (!parsed.success) return c.json({ error: '구독 정보를 확인해 주세요' }, 400)
    subscribe(parsed.data)
    return c.json({ ok: true })
  }
  const remove = async (c: Context) => {
    const parsed = endpointSchema.safeParse(await body(c))
    if (!parsed.success) return c.json({ error: '구독 주소를 확인해 주세요' }, 400)
    unsubscribe(parsed.data.endpoint)
    return c.body(null, 204)
  }
  const test = async (c: Context) => {
    const notice = { title: '그때살게', body: '알림이 잘 도착했어요', url: '/' }
    const results = await Promise.all(subscriptions().map((sub) => deliver(db, send, sub, notice)))
    const sent = results.filter((result) => result === 'sent').length
    if (!sent) return c.json({ error: '알림 구독과 연결을 확인해 주세요' }, 503)
    return c.json({ ok: true, sent })
  }
  return api.get('/key', key).post('/subscribe', add).delete('/subscribe', remove).post('/test', test)
}
