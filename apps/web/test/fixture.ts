import { intake } from '../../server/src/routes/intake'
import { mkdtempSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import type { Server } from 'node:http'
import { once } from 'node:events'
import { createApp } from '../../server/src/app'
import { openDb } from '../../server/src/db'
import { mountStatic } from '../../server/src/static'
import { DAY } from '@price-watch/core'
import axios from 'axios'

const { serve } = createRequire(new URL('../../server/package.json', import.meta.url))('@hono/node-server')
export const fixture = async (days: number) => {
  const db = openDb(':memory:')
  let now = Date.now()
  const app = createApp(db, () => now)
  const dir = mkdtempSync(fileURLToPath(new URL('./intake-', import.meta.url)))
  app.route(
    '/api',
    intake(db, () => now, dir + '/test.key')
  )
  rmSync(dir, { recursive: true })
  mountStatic(app)
  const server: Server = serve({ fetch: app.fetch, hostname: '127.0.0.1', port: 0 })
  await once(server, 'listening')
  const address = server.address()
  if (!address || typeof address === 'string') throw Error('port')
  const baseURL = 'http://127.0.0.1:' + address.port
  const { post } = axios.create({ baseURL: baseURL + '/api' })
  const seed = async (name: string, target: number, mall: string, base: number) => {
    const { data: item } = await post('/items', { name, target })
    const { data: offer } = await post('/items/' + item.id + '/offers', {
      mall,
      url: 'https://example.org/' + item.id,
      source: 'page'
    })
    for (let i = 0; i < days; i++) {
      now = Date.now() - (days - i - 1) * DAY
      const price =
        base + 1000 * Math.round(6 * Math.sin(i * 0.53) + 3 * Math.cos(i * 1.3) + (days - i) * 0.15)
      await post('/offers/' + offer.id + '/prices', { price })
    }
  }
  await seed('소니 WH-1000XM5 블랙', 310000, '컴퓨존', 327000)
  if (days) {
    await seed('LG 울트라기어 27인치 모니터', 290000, '하이마트', 279000)
    await seed('로지텍 MX Keys S', 119000, '11번가', 135000)
  }
  const close = () => {
    server.close()
    server.closeAllConnections()
    db.close()
  }
  return { baseURL, close }
}
