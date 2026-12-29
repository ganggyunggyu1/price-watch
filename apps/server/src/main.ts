import { serve } from '@hono/node-server'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { startAlerts } from './alerts'
import { createApp } from './app'
import { startChecker } from './checker'
import { openDb } from './db'
import { pushRoutes } from './routes/push'
import { mountStatic } from './static'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
mkdirSync('../../data', { recursive: true })
const db = openDb(process.env.PRICE_DB ?? '../../data/price.db')
const app = createApp(db)
app.route('/api/push', pushRoutes(db))
mountStatic(app)
const port = Number(process.env.PRICE_PORT ?? 5710)
const server = serve({ fetch: app.fetch, hostname: '127.0.0.1', port })
const stopChecker = startChecker(db)
const stopAlerts = startAlerts(db)
const stop = async () => {
  stopChecker()
  await stopAlerts()
  server.close()
  process.exit(0)
}
process.once('SIGTERM', stop).once('SIGINT', stop)
