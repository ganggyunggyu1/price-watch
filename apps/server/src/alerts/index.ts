import type { DatabaseSync } from 'node:sqlite'
import { dayStart } from '@price-watch/core'
import { monitoring, transaction } from '../db'
import { deliver, sender, type Send } from '../push'
import { pending, priceJob } from './notices'

const active = new WeakMap<DatabaseSync, Promise<void>>()
const dispatch = async (db: DatabaseSync, send: Send, clock: () => number) => {
  const now = clock()
  db.exec(`CREATE TABLE IF NOT EXISTS push_receipts(
    event TEXT, endpoint TEXT, at INTEGER, PRIMARY KEY(event,endpoint))`)
  db.prepare("DELETE FROM push_receipts WHERE event LIKE 'stopped:%' AND at<?").run(dayStart(now))
  const seen = db.prepare('SELECT 1 FROM push_receipts WHERE event=? AND endpoint=?')
  const save = db.prepare('INSERT OR IGNORE INTO push_receipts VALUES(?,?,?)')
  const mark = db.prepare('UPDATE alerts SET sentAt=? WHERE id=? AND createdAt=? AND sentAt IS NULL')
  const clear = db.prepare('DELETE FROM push_receipts WHERE event=?')
  for (const { keys, rows, notice } of pending(db, now)) {
    const results = await Promise.all(
      monitoring(db)
        .subscriptions()
        .map(async (sub) => {
          const { endpoint } = sub
          const unseen = keys.map((key) => !seen.get(key, endpoint))
          if (!unseen.some(Boolean)) return 'sent'
          const message =
            rows.length && unseen.includes(false)
              ? priceJob(rows.filter((_, index) => unseen[index])).notice
              : notice
          const result = await deliver(db, send, sub, message)
          if (result === 'sent')
            transaction(db, () => {
              for (const key of keys) save.run(key, endpoint, clock())
            })
          return result
        })
    )
    if (!rows.length || !results.includes('sent') || results.includes('retry')) continue
    transaction(db, () => {
      for (const { id, createdAt } of rows) mark.run(clock(), id, createdAt)
      for (const key of keys) clear.run(key)
    })
  }
}
export const flushAlerts = (db: DatabaseSync, send: Send, clock = Date.now) => {
  const running = active.get(db)
  if (running) return running
  const task = dispatch(db, send, clock).finally(() => active.delete(db))
  active.set(db, task)
  return task
}
export const startAlerts = (db: DatabaseSync, send = sender(), clock = Date.now) => {
  const report = () => console.error('알림 발송 내역을 확인하지 못했어요')
  const tick = () => {
    void flushAlerts(db, send, clock).catch(report)
  }
  const timer = setInterval(tick, 15000)
  timer.unref()
  tick()
  return async () => {
    clearInterval(timer)
    await active.get(db)
  }
}
