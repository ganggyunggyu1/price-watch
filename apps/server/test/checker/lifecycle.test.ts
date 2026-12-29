import { expect, it, vi } from 'vitest'
import { openDb, records, monitoring } from '../../src/db'
import { startChecker, createChecker } from '../../src/checker'
const setup = () => {
  const db = openDb(':memory:')
  const { insert } = records(db)
  const { id: itemId } = insert('items', { name: '상품' })
  const add = (url: string) =>
    insert('offers', { itemId, mall: '몰', url, source: 'page', shipping: 0, intervalMs: 21600000 })
  const { id } = add('http://127.0.0.1:5711/jsonld')
  return { db, add, id }
}
it('종료 함수는 진행 중인 읽기를 취소하고 뒤늦은 결과를 무시한다', async () => {
  const { db, id } = setup()
  const read = vi.fn(async () => ({ name: '모니터', price: 100, inStock: true }))
  const stop = startChecker(db, { read })
  stop()
  await Promise.resolve()
  expect(read).toHaveBeenCalledOnce()
  expect(monitoring(db).checks(id)).toHaveLength(0)
  db.close()
})
it('다른 몰은 동시에 읽고 성공한 재시도는 실패 횟수를 초기화한다', async () => {
  const { db, id, add } = setup()
  add('https://www.compuzone.co.kr/product/product_detail.htm?ProductNo=1390955')
  const read = vi
    .fn(async () => ({ name: '모니터', price: 100, inStock: true }))
    .mockRejectedValueOnce(Error('offline'))
  let time = 0
  const checker = createChecker(db, { now: () => time, read })
  const first = checker.tick()
  expect(read).toHaveBeenCalledTimes(2)
  await first
  time = 60000
  await checker.tick()
  time += 21600000
  read.mockRejectedValue(Error('offline'))
  await checker.tick()
  time += 60000
  await checker.tick()
  expect(checker.isStopped(id)).toBe(false)
  expect(
    monitoring(db)
      .checks(id)
      .map((row) => row.ok)
  ).toEqual([0, 1, 0, 0])
  db.close()
})
