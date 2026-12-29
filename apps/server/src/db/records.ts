import type { DatabaseSync, SQLInputValue } from 'node:sqlite'
import type { Item, Offer, Perk, Observation, Alert } from '@price-watch/core'
type Tables = {
  items: Item
  offers: Offer
  perks: Perk
  alerts: Alert
  prices: Observation & { offerId: number }
}
type Table = keyof Tables
const JSON_FIELDS = ['decision', 'rules', 'reasons', 'disabled']
const decode = <T>(row: Record<string, unknown>): T => {
  for (const key of JSON_FIELDS) if (typeof row[key] === 'string') row[key] = JSON.parse(row[key])
  if ('inStock' in row) row.inStock = Boolean(row.inStock)
  for (const [key, value] of Object.entries(row))
    if (
      value === null &&
      !['paid', 'purchasedAt', 'target', 'checkedAt', 'sentAt', 'openedAt', 'rearmedAt'].includes(key)
    )
      delete row[key]
  return row as T
}
const fields = (data: object) => {
  const keys = Object.keys(data)
  if (!keys.length || keys.some((key) => !/^[a-zA-Z]+$/.test(key))) throw Error('필드를 확인해 주세요')
  const values: SQLInputValue[] = Object.entries(data).map(([key, value]) =>
    JSON_FIELDS.includes(key) ? JSON.stringify(value) : typeof value === 'boolean' ? Number(value) : value
  )
  return { keys, values }
}
export const records = (db: DatabaseSync) => {
  const list = <K extends Table>(table: K, filter?: 'itemId' | 'offerId', id?: number) =>
    db
      .prepare(`SELECT * FROM ${table} ${filter ? 'WHERE ' + filter + '=?' : ''} ORDER BY id`)
      .all(...(filter ? [id!] : []))
      .map((row) => decode<Tables[K]>(row))
  const get = <K extends Table>(table: K, id: number) => {
    const row = db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(id)
    return row ? decode<Tables[K]>(row) : undefined
  }
  const insert = <K extends Table>(table: K, data: Partial<Tables[K]>) => {
    const { keys, values } = fields(data)
    const { lastInsertRowid } = db
      .prepare(`INSERT INTO ${table} (${keys}) VALUES (${keys.map(() => '?')})`)
      .run(...values)
    return get(table, Number(lastInsertRowid))!
  }
  const update = <K extends Table>(table: K, id: number, data: Partial<Tables[K]>) => {
    const { keys, values } = fields(data)
    db.prepare(`UPDATE ${table} SET ${keys.map((key) => key + '=?')} WHERE id=?`).run(...values, id)
    return get(table, id)
  }
  const remove = (table: Table, id: number) => db.prepare(`DELETE FROM ${table} WHERE id=?`).run(id).changes
  return { list, get, insert, update, remove }
}
export const transaction = <T>(db: DatabaseSync, run: () => T) => {
  db.exec('BEGIN IMMEDIATE')
  try {
    const value = run()
    db.exec('COMMIT')
    return value
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
