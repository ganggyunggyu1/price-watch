import type { DatabaseSync } from 'node:sqlite'
import { DAY } from '@price-watch/core'
export const monitoring = (db: DatabaseSync) => ({
  check: (offerId: number, at: number, durationMs: number, error: string | null = null) => {
    db.prepare('INSERT INTO checks(offerId,at,ok,error,durationMs) VALUES(?,?,?,?,?)').run(
      offerId,
      at,
      Number(error === null),
      error,
      durationMs
    )
    db.prepare('DELETE FROM checks WHERE at < ?').run(at - 30 * DAY)
  },
  checks: (offerId: number) => db.prepare('SELECT * FROM checks WHERE offerId=? ORDER BY id').all(offerId),
  subscribe: (sub: { endpoint: string; keys: Record<string, string> }) =>
    db.prepare('INSERT OR REPLACE INTO push_subs VALUES(?,?)').run(sub.endpoint, JSON.stringify(sub)),
  unsubscribe: (endpoint: string) => db.prepare('DELETE FROM push_subs WHERE endpoint=?').run(endpoint),
  subscriptions: () =>
    db
      .prepare('SELECT subscription FROM push_subs')
      .all()
      .map((row) => JSON.parse(String(row.subscription)))
})
