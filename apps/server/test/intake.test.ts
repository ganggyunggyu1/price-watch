import { expect, it, afterEach } from 'vitest'
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { openDb, records } from '../src/db'
import { Hono } from 'hono'
import { intake } from '../src/routes/intake'

const setup = () => {
  const dir = mkdtempSync('ops/intake-')
  const file = dir + '/intake.key'
  const db = openDb(':memory:')
  const look = async () => ({ name: '몰에서 읽은 이름', price: 498000, inStock: true })
  const app = new Hono().route('/api', intake(db, Date.now, file, look))
  const post = (data: unknown, headers = {}, remoteAddress = '127.0.0.1', path = '') =>
    app.request(
      '/api/intake' + path,
      { method: 'POST', body: JSON.stringify(data), headers },
      { incoming: { socket: { remoteAddress } } }
    )
  return { dir, file, db, post, ...records(db) }
}
let test: ReturnType<typeof setup>
afterEach(() => {
  test.db.close()
  rmSync(test.dir, { recursive: true })
})
const text = '모니터 https://m.compuzone.co.kr/product/product_detail.htm?ProductNo=123&utm_source=a'
it('로컬 소켓만 키를 생략하고 프록시와 외부는 키를 검사해요', async () => {
  test = setup()
  const { file, post, db, list } = test
  const key = readFileSync(file, 'utf8')
  expect(statSync(file).mode & 0o777).toBe(0o600)
  expect(Buffer.from(key, 'hex')).toHaveLength(32)
  intake(db, Date.now, file)
  expect((await post({ text }, {}, '100.1.1.1')).status).toBe(401)
  expect((await post({ text }, { 'Tailscale-User-Login': 'me' })).status).toBe(401)
  expect((await post({ text }, { 'X-Forwarded-For': '100.1.1.1', 'X-Intake-Key': 'bad' })).status).toBe(401)
  expect(list('items')).toHaveLength(0)
  expect((await post({ text }, { 'X-Intake-Key': key }, '100.1.1.1')).ok).toBe(true)
})
it('미리보기 뒤 같은 링크를 합치고 다른 몰을 묶어요', async () => {
  test = setup()
  const { post, list } = test
  expect(await (await post({ text }, {}, '127.0.0.1', '/parse')).json()).toMatchObject({
    auto: true,
    productId: '123',
    title: '몰에서 읽은 이름',
    price: 498000
  })
  expect(list('items')).toHaveLength(0)
  expect((await post({ text, target: 100 })).ok).toBe(true)
  expect(
    (await post({ text: text.replace('m.', 'www.').replace('source=a', 'source=b'), price: 90 })).ok
  ).toBe(true)
  expect((await post({ text: 'https://example.org/1', itemId: 1 })).ok).toBe(true)
  expect(list('items')).toMatchObject([{ name: '모니터', target: 100 }])
  expect(list('offers')).toMatchObject([
    { source: 'page', itemId: 1 },
    { source: 'manual', itemId: 1 }
  ])
  expect(list('prices')).toMatchObject([{ price: 90, source: 'manual' }])
  expect(list('alerts')).toHaveLength(1)
})
it('잘못된 입력은 아무것도 저장하지 않아요', async () => {
  test = setup()
  const { post, list } = test
  expect((await post({ text, price: -1 })).status).toBe(400)
  expect((await post({ text: '없음' })).status).toBe(400)
  expect((await post({ text, itemId: 9 })).status).toBe(404)
  expect(list('items')).toHaveLength(0)
})
it('공유 글에 이름이 없으면 몰에서 읽은 이름으로 담아요', async () => {
  test = setup()
  const { post, list } = test
  expect((await post({ text: text.slice(text.indexOf('http')), target: 100 })).ok).toBe(true)
  expect(list('items')[0].name).toBe('몰에서 읽은 이름')
})
