import { createRequire } from 'node:module'
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import type { PushSubscription, VapidKeys } from 'web-push'
import { monitoring } from '../db'

const webPush: typeof import('web-push') = createRequire(import.meta.url)('web-push')
export type Notice = { title: string; body: string; url: string; tag?: string }
export type Send = (sub: PushSubscription, notice: Notice) => Promise<void>
export const loadKeys = (file = resolve('../../data/vapid.json')): VapidKeys => {
  mkdirSync(dirname(file), { recursive: true })
  try {
    const contents = readFileSync(file, 'utf8')
    chmodSync(file, 0o600)
    return JSON.parse(contents)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    const keys = webPush.generateVAPIDKeys()
    writeFileSync(file, JSON.stringify(keys), { flag: 'wx', mode: 0o600 })
    return keys
  }
}
export const sender =
  (keys = loadKeys()): Send =>
  async (sub, notice) => {
    await webPush.sendNotification(sub, JSON.stringify(notice), {
      vapidDetails: { subject: 'mailto:admin@price-watch.local', ...keys },
      TTL: 3600,
      timeout: 10000,
      urgency: 'high'
    })
  }
export const deliver = async (db: DatabaseSync, send: Send, sub: PushSubscription, notice: Notice) => {
  try {
    await send(sub, notice)
    return 'sent'
  } catch (error) {
    const status = (error as { statusCode?: number })?.statusCode
    if (status !== 404 && status !== 410) return 'retry'
    monitoring(db).unsubscribe(sub.endpoint)
    return 'expired'
  }
}
