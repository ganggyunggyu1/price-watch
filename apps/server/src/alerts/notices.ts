import type { DatabaseSync } from 'node:sqlite'
import { dayStart, type Alert } from '@price-watch/core'
import type { Notice } from '../push'

type Row = Pick<Alert, 'id' | 'itemId' | 'amount' | 'createdAt'> & {
  name: string
  mall: string
  reasons: string
}
type Job = { keys: string[]; rows: Row[]; notice: Notice }
const format = (reason: string) =>
  reason
    .replace(/^목표가에 닿음 .*목표 (\d+)원$/, '목표 $1원에 닿았어요')
    .replace(/(\d+)원/g, (_, n) => Number(n).toLocaleString('ko-KR') + '원')
const MALLS: Record<string, string> = {
  compuzone: '컴퓨존',
  himart: '하이마트',
  mock: '모의 몰',
  naver: '네이버',
  coupang: '쿠팡',
  '11st': '11번가',
  danawa: '다나와'
}
const label = (mall: string) => (Object.hasOwn(MALLS, mall) ? MALLS[mall] : mall)
export const priceJob = (rows: Row[]): Job => {
  const { name, amount, itemId } = rows[0]
  const body = rows
    .map(({ reasons, mall }) => {
      const list: string[] = JSON.parse(reasons)
      return [...list.filter((reason) => !reason.startsWith('기록 ')).map(format), label(mall)].join(' · ')
    })
    .join('\n')
  const keys = rows.map(({ id, createdAt }) => 'price:' + id + ':' + createdAt)
  return {
    keys,
    rows,
    notice: {
      title: name + ' ' + amount.toLocaleString('ko-KR') + '원',
      body,
      url: '/items/' + itemId,
      tag: keys[0]
    }
  }
}
export const pending = (db: DatabaseSync, now: number): Job[] => {
  const rows = db
    .prepare(
      `SELECT a.id,a.itemId,a.amount,a.createdAt,a.reasons,i.name,o.mall
    FROM alerts a JOIN items i ON i.id=a.itemId JOIN offers o ON o.id=a.offerId
    WHERE a.sentAt IS NULL ORDER BY a.amount,a.id`
    )
    .all() as Row[]
  const groups = new Map<number, Row[]>()
  for (const row of rows) {
    const group = groups.get(row.itemId) ?? []
    group.push(row)
    groups.set(row.itemId, group)
  }
  const jobs = Array.from(groups.values(), priceJob)
  const stopped = db
    .prepare(
      `WITH recent AS (
    SELECT offerId,ok,row_number() OVER(PARTITION BY offerId ORDER BY at DESC,id DESC) AS n FROM checks
  ) SELECT mall,min(itemId) AS itemId FROM offers WHERE id IN
    (SELECT offerId FROM recent WHERE n<=3 GROUP BY offerId HAVING sum(ok)=0 AND count(*)=3)
    GROUP BY mall`
    )
    .all()
  for (const { mall, itemId } of stopped) {
    const tag = 'stopped:' + dayStart(now) + ':' + mall
    jobs.push({
      keys: [tag],
      rows: [],
      notice: { title: label(String(mall)), body: '가격을 못 읽고 있어요', url: '/items/' + itemId, tag }
    })
  }
  return jobs
}
