import type { DatabaseSync } from 'node:sqlite'
import { records, watch, monitoring } from '../db'
import { readPage } from './read'
import { schedule } from './schedule'

type Options = { now?: () => number; read?: typeof readPage }
export const createChecker = (db: DatabaseSync, { now = Date.now, read = readPage }: Options = {}) => {
  const { next, isStopped } = schedule(db)
  const { get } = records(db)
  const { observe } = watch(db)
  const { check } = monitoring(db)
  const blocked = new Map<string, number>()
  const running = new Set<string>()
  const controller = new AbortController()
  const { signal } = controller
  const run = async ({ offer, mall }: ReturnType<typeof next>[number]) => {
    const { key } = mall
    const { id, url, itemId } = offer
    const start = now()
    if (running.has(key) || start < (blocked.get(key) ?? 0)) return
    running.add(key)
    blocked.set(key, start + 10000)
    const valid = () => {
      if (signal.aborted) return false
      const current = get('offers', id)
      return (
        current?.url === url &&
        current.itemId === itemId &&
        current.source === 'page' &&
        current.checkedAt === offer.checkedAt &&
        get('items', itemId)?.purchasedAt === null
      )
    }
    try {
      const product = await read(mall, signal)
      const end = now()
      if (valid()) observe(id, { ...product, source: 'page' }, end, end - start)
    } catch (error) {
      const end = now()
      if (valid()) check(id, end, end - start, error instanceof Error ? error.message : '가격 확인 실패')
    } finally {
      running.delete(key)
    }
  }
  const tick = async () => {
    if (!signal.aborted) await Promise.all(next(now(), blocked).map(run))
  }
  return { tick, isStopped, stop: () => controller.abort() }
}

export const startChecker = (db: DatabaseSync, options?: Options) => {
  const { tick, stop } = createChecker(db, options)
  const poll = () => void tick().catch((error) => console.error('가격 확인 실행 오류', error))
  const timer = setInterval(poll, 1000)
  timer.unref()
  poll()
  return () => {
    clearInterval(timer)
    stop()
  }
}
