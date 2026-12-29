import { createServer, request, type RequestListener } from 'node:http'
import { once } from 'node:events'
import { expect, it, vi } from 'vitest'
import { DAY } from '@price-watch/core'
import { monitoring, openDb, records, watch } from '../../src/db'
import { flushAlerts } from '../../src/alerts'
import type { Notice, Send } from '../../src/push'

let mall: (req: Request) => Promise<Response>
vi.mock('@hono/node-server', () => ({
  serve: ({ fetch }: { fetch: typeof mall }) => {
    mall = fetch
  }
}))
const setPrice = async (price: number) => {
  await mall(new Request('http://mall/set', { method: 'POST', body: JSON.stringify({ price }) }))
  const page = await (await mall(new Request('http://mall/jsonld'))).text()
  return JSON.parse(page.split('<script type="application/ld+json">')[1].split('</script>')[0]).offers.price
}
const send: Send = ({ endpoint }, notice) =>
  new Promise<void>((resolve, reject) => {
    const received = () => resolve()
    request(endpoint, { method: 'POST' }, received).on('error', reject).end(JSON.stringify(notice))
  })
it('모의 몰 가격 50회 변경 후 60초 안에 합쳐서 한 번씩 보내고 다시 받기를 지원해요', async () => {
  await import('../../../../tools/mock-mall/src/main')
  let now = 20 * DAY
  const clock = () => now
  const messages: Notice[] = []
  const receive: RequestListener = async (req, res) => {
    let data = ''
    for await (const chunk of req) data += chunk
    messages.push(JSON.parse(data))
    res.end()
  }
  const server = createServer(receive).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const db = openDb(':memory:')
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw Error()
    monitoring(db).subscribe({ endpoint: 'http://127.0.0.1:' + address.port, keys: {} })
    const { insert, list } = records(db)
    insert('items', { name: '니트', target: 40000 })
    insert('offers', { itemId: 1, mall: 'compuzone', source: 'page', shipping: 0 })
    const { observe, rearm } = watch(db)
    for (let day = 1; day <= 16; day++) observe(1, { price: 48000 }, day * DAY)
    for (let i = 0; i < 50; i++) {
      if (i) rearm(1, now)
      const price = await setPrice(39000 - i)
      observe(1, { price, inStock: false }, now++)
      observe(1, { price, inStock: false }, now++)
      observe(1, { price }, now++)
      observe(1, { price }, now++)
      now += 15000
      await Promise.all([flushAlerts(db, send, clock), flushAlerts(db, send, clock)])
      await flushAlerts(db, send, clock)
      expect(messages).toHaveLength(i + 1)
      expect(messages[i].title).toBe('니트 ' + price.toLocaleString('ko-KR') + '원')
    }
    expect(messages[0].url).toBe('/items/1')
    for (const reason of ['목표 40,000원에 닿았어요', '90일 최저', '평소', '입고', '컴퓨존'])
      expect(messages[0].body).toContain(reason)
    expect(list('alerts')).toHaveLength(50)
    for (const { sentAt, createdAt } of list('alerts')) {
      expect(sentAt).not.toBeNull()
      expect(sentAt! - createdAt).toBeLessThan(60000)
    }
  } finally {
    server.close()
    db.close()
  }
})
