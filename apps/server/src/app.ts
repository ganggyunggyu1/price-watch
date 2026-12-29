import { Hono, type Context } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { ZodError } from 'zod'
import type { DatabaseSync } from 'node:sqlite'
import { routes } from './routes'
import { intake } from './routes/intake'
const handleError = (error: Error, c: Context) => {
  if (error instanceof ZodError || (error instanceof HTTPException && error.status === 400))
    return c.json({ error: '입력한 값을 확인해 주세요' }, 400)
  if (error instanceof HTTPException && error.status === 404)
    return c.json({ error: '항목을 찾을 수 없어요' }, 404)
  console.error(error)
  return c.json({ error: '처리하지 못했어요' }, 500)
}
export const createApp = (db: DatabaseSync, clock = Date.now) => {
  const app = new Hono()
  app.onError(handleError)
  app.route('/api', routes(db, clock))
  app.route('/api', intake(db, clock))
  return app
}
