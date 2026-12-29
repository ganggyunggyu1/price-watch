import { randomBytes, timingSafeEqual } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { type Context, Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import { parseLink } from '@price-watch/core'
import { readPage } from '../checker/read'
import { records, transaction, watch } from '../db'
import { resolveMall } from '../malls'
import { itemSchema, offerSchema, priceSchema } from './schemas'

const ROOT = import.meta.url.endsWith('/routes/intake.ts') ? '../../../../' : '../../../'
const KEY_FILE = fileURLToPath(new URL(ROOT + 'data/intake.key', import.meta.url))
const loadKey = (file: string) => {
  mkdirSync(dirname(file), { recursive: true })
  if (!existsSync(file)) writeFileSync(file, randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 })
  chmodSync(file, 0o600)
  const key = readFileSync(file, 'utf8').trim()
  if (!/^[a-f0-9]{64}$/.test(key)) throw Error('intake.key 형식 오류')
  return Buffer.from(key)
}
const authorized = (c: Context, key: Buffer) => {
  const local = c.env?.incoming?.socket?.remoteAddress === '127.0.0.1'
  const proxy = [...c.req.raw.headers.keys()].some((k) =>
    /^(tailscale-|x-forwarded-|forwarded$|x-real-ip$)/i.test(k)
  )
  if (local && !proxy) return true
  const value = Buffer.from(c.req.header('X-Intake-Key') ?? '')
  return value.length === key.length && timingSafeEqual(value, key)
}
const schema = z.strictObject({
  text: z.string().trim().min(1).max(16384),
  price: priceSchema.shape.price.optional(),
  target: itemSchema.shape.target,
  itemId: z.int().positive().optional()
})
const read = async (c: Context) => {
  const { data } = schema.safeParse(await c.req.json().catch(() => null))
  if (!data) throw new HTTPException(400)
  const link = parseLink(data.text)
  if (!link) throw new HTTPException(400)
  return { ...data, link }
}
// 주소를 붙이면 이름과 지금 가격을 바로 보여 준다. 못 읽으면 손으로 넣는다
const lookup = async (url: string) => {
  const mall = resolveMall(url)
  return mall && readPage(mall, AbortSignal.timeout(8000))
}
export const intake = (db: DatabaseSync, clock = Date.now, file = KEY_FILE, look = lookup) => {
  const key = loadKey(file)
  const { list, get, insert, update } = records(db)
  const { observe } = watch(db)
  const preview = async (c: Context) => {
    const { link } = await read(c)
    const found = link.auto ? await look(link.url).catch(() => null) : null
    if (!found) return c.json(link)
    const { name, price, inStock } = found
    return c.json({ ...link, title: name, price, inStock })
  }
  const save = async (c: Context) => {
    if (!authorized(c, key)) return c.json({ error: '담기 키를 확인해 주세요' }, 401)
    const { link, price, target, itemId } = await read(c)
    const { url, mall, productId, auto } = link
    const known = list('offers').some((o) => o.url === url)
    const title = link.title || (auto && !known && (await look(url).catch(() => null))?.name)
    const saved = transaction(db, () => {
      const prior = list('offers').find((o) => o.url === url || parseLink(o.url)?.url === url)
      if (prior && itemId && prior.itemId !== itemId) return null
      const id = prior?.itemId ?? itemId
      if (id && !get('items', id)) throw new HTTPException(404)
      const name = title || [new URL(url).hostname, productId].filter(Boolean).join(' ')
      const owner = id ?? insert('items', { name, target: target ?? null }).id
      if (id && target !== undefined) update('items', id, { target })
      const fields = offerSchema.parse({
        url,
        mall,
        ...(productId && { productId }),
        source: auto ? 'page' : 'manual'
      })
      const offer = prior ?? insert('offers', { itemId: owner, ...fields })
      return { itemId: owner, offerId: offer.id, merged: !!prior }
    })
    if (!saved) return c.json({ error: '다른 물건에 담긴 링크예요' }, 409)
    if (price !== undefined) observe(saved.offerId, { price, source: 'manual' }, clock())
    return c.json(
      { ...saved, message: saved.merged ? '기존 링크에 합쳤어요' : '담았어요' },
      saved.merged ? 200 : 201
    )
  }
  return new Hono().post('/intake/parse', preview).post('/intake', save)
}
