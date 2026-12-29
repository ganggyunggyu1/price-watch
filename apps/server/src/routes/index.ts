import { Hono, type Context } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import type { DatabaseSync } from 'node:sqlite'
import { records, watch } from '../db'
import { idSchema, itemSchema, offerSchema, priceSchema, perkSchema, perkFields } from './schemas'
const id = (c: Context) => idSchema.parse(c.req.param('id'))
const body = async (c: Context): Promise<unknown> => {
  try {
    return await c.req.json()
  } catch {
    throw new HTTPException(400)
  }
}
const required = <T>(value: T | undefined) => {
  if (!value) throw new HTTPException(404)
  return value
}
const nonempty = (data: object) => Object.keys(data).length > 0
export const routes = (db: DatabaseSync, clock: () => number) => {
  const api = new Hono()
  const { list, get, insert, update, remove } = records(db)
  const { detail, rearm, observe } = watch(db)
  const health = (c: Context) => c.json({ ok: true })
  const items = (c: Context) => c.json(list('items').map((item) => detail(item.id, clock())!))
  const item = (c: Context) => c.json(required(detail(id(c), clock())))
  const addItem = async (c: Context) => c.json(insert('items', itemSchema.parse(await body(c))), 201)
  const editItem = async (c: Context) =>
    c.json(
      required(
        update(
          'items',
          id(c),
          itemSchema
            .partial()
            .refine(nonempty)
            .parse(await body(c))
        )
      )
    )
  const drop = (table: 'items' | 'perks') => (c: Context) => {
    required(remove(table, id(c)))
    return c.body(null, 204)
  }
  const addOffer = async (c: Context) => {
    const itemId = id(c)
    required(get('items', itemId))
    return c.json(insert('offers', { itemId, ...offerSchema.parse(await body(c)) }), 201)
  }
  const addPrice = async (c: Context) =>
    c.json(required(observe(id(c), priceSchema.parse(await body(c)), clock())))
  const reset = (c: Context) => c.json(required(rearm(id(c), clock())))
  const perks = (c: Context) => c.json(list('perks'))
  const addPerk = async (c: Context) => c.json(insert('perks', perkSchema.parse(await body(c))), 201)
  const editPerk = async (c: Context) => {
    const patch = perkFields
      .partial()
      .refine(nonempty)
      .parse(await body(c))
    const { id: perkId, ...existing } = required(get('perks', id(c)))
    perkSchema.parse({ ...existing, ...patch })
    return c.json(required(update('perks', perkId, patch)))
  }
  api.get('/health', health)
  api.get('/items', items).post('/items', addItem)
  api.get('/items/:id', item).patch('/items/:id', editItem).delete('/items/:id', drop('items'))
  api.post('/items/:id/offers', addOffer).post('/items/:id/rearm', reset)
  api.post('/offers/:id/prices', addPrice)
  api.get('/perks', perks).post('/perks', addPerk)
  api.patch('/perks/:id', editPerk).delete('/perks/:id', drop('perks'))
  return api
}
