import { expect, it, vi } from 'vitest'
import { openDb, records, monitoring } from '../../src/db'
import { createChecker } from '../../src/checker'
const HOUR = 3600000
const setup = (price = 110) => {
  const db = openDb(':memory:')
  const { insert, get, list, update } = records(db)
  const item = insert('items', { name: 'TV', target: 100 })
  const add = (url = 'http://127.0.0.1:5711/body') =>
    insert('offers', { itemId: item.id, mall: '몰', source: 'page', url, shipping: 0, intervalMs: 6 * HOUR })
  const { id } = add()
  const read = vi.fn(async () => ({ name: 'TV', price, inStock: true }))
  let time = 0
  const checker = createChecker(db, { now: () => time, read })
  const at = async (t: number) => {
    time = t
    await checker.tick()
  }
  return { at, db, read, add, id, get, list, update, checker }
}
it.each([
  [110, HOUR],
  [111, 6 * HOUR]
])('결제액 %i일 때 다음 확인까지 기다린다', async (price, delay) => {
  const { at, read } = setup(price)
  await at(0)
  await at(delay - 1)
  expect(read).toHaveBeenCalledTimes(1)
  await at(delay)
  expect(read).toHaveBeenCalledTimes(2)
})
it('같은 몰은 10초씩 띄우고 겹친 실행과 미지원 주소를 건너뛴다', async () => {
  const { at, read, add } = setup()
  add('http://127.0.0.1:5711/jsonld')
  add('https://example.org')
  await Promise.all([at(0), at(0)])
  await at(9999)
  expect(read).toHaveBeenCalledTimes(1)
  await at(10000)
  await at(20000)
  expect(read).toHaveBeenCalledTimes(2)
})
it('1분, 5분 후에도 실패하면 재시작해도 멈춤 상태다', async () => {
  const { at, read, db, id } = setup()
  read.mockRejectedValue(Error('offline'))
  for (const t of [0, 59999, 60000, 359999, 360000, 400000]) await at(t)
  const restarted = createChecker(db, { read, now: () => 7 * HOUR })
  await restarted.tick()
  expect(restarted.isStopped(id)).toBe(true)
  expect(
    monitoring(db)
      .checks(id)
      .map((row) => row.at)
  ).toEqual([0, 60000, 360000])
})
it('급락하면 10분 뒤 같은 값이 확인될 때만 저장한다', async () => {
  const { at, read, list } = setup()
  await at(0)
  read.mockResolvedValue({ name: 'TV', price: 50, inStock: true })
  await at(HOUR)
  await at(HOUR + 599999)
  expect(list('prices')).toHaveLength(1)
  await at(HOUR + 600000)
  expect(list('prices').map((row) => row.price)).toEqual([110, 50])
})
it('구매 완료, 수동 기록, 상품 변경 검토는 건너뛴다', async () => {
  const { at, read, update, id } = setup()
  update('offers', id, { source: 'manual' })
  await at(0)
  update('offers', id, { source: 'page', name: '다른 이름' })
  await at(10000)
  await at(7 * HOUR)
  expect(read).toHaveBeenCalledTimes(1)
  update('offers', id, { name: 'TV', decision: { status: 'ok', rules: [], reasons: [] } })
  update('items', 1, { purchasedAt: 10 })
  await at(8 * HOUR)
  expect(read).toHaveBeenCalledTimes(1)
})
