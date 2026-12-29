import { serveStatic } from '@hono/node-server/serve-static'
import type { Hono } from 'hono'
import { fileURLToPath } from 'node:url'

export const mountStatic = (app: Hono) => {
  const root = fileURLToPath(new URL('../../web/dist/', import.meta.url))
  const shell = serveStatic({ root, rewriteRequestPath: () => '/index.html' })
  app.get('/add', shell).get('/perks', shell).get('/items/:id{[0-9]+}', shell)
  app.get('/*', serveStatic({ root }))
}
