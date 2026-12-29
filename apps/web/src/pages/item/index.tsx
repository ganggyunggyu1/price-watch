import { mallName } from '../../shared'
import type { ItemDetail } from '@price-watch/core'
import { useData, won, ranked, available, latest, gap, status } from '../../shared'
import { Actions } from './actions'
import { Chart } from './chart'

export const Item = () => {
  const { data, error } = useData<ItemDetail>(location.pathname)
  if (!data) return <p>{error ? '물건을 찾지 못했어요' : '불러오는 중이에요'}</p>
  const { name, target } = data
  const offers = ranked(data)
  const [best] = offers
  if (!best)
    return (
      <>
        <h1>{name}</h1>
        <a href="/add">몰 연결하기</a>
      </>
    )
  const { mall, prices, stats, decision } = best
  const payment = available(best) ? latest(best)?.payment : undefined
  const reason = decision.reasons.find((r) => !r.startsWith('기록') && !r.startsWith('목표가'))
  const hit = target !== null && payment != null && payment <= target
  return (
    <>
      <a className="back" href="/">
        ‹ 살 것 목록
      </a>
      <h1 className="truncate">{name}</h1>
      <div className="row mt-2">
        <strong>{won(payment)}</strong>
        <span className="truncate">{mallName(mall)}</span>
      </div>
      <p className={hit ? 'hit' : ''}>{payment == null ? status(best) : (reason ?? gap(target, payment))}</p>
      <Chart key={best.id} prices={prices} target={target} />
      <div className="row muted my-3">
        <span>최근 90일 · 배송비 포함</span>
        <span>{stats.days < 14 ? '기록 ' + stats.days + (stats.days ? '일째' : '일') : ''}</span>
      </div>
      <dl className="grid grid-cols-3 pb-4">
        <div>
          <dt>최고</dt>
          <dd>{won(stats.high)}</dd>
        </div>
        <div>
          <dt>평소</dt>
          <dd>{won(stats.median)}</dd>
        </div>
        <div>
          <dt>최저</dt>
          <dd>{won(stats.low)}</dd>
        </div>
      </dl>
      {offers.map((o) => (
        <div key={o.id} className="row offer">
          <span className="truncate">{mallName(o.mall)}</span>
          <b>{available(o) ? won(latest(o)?.payment) : status(o)}</b>
          <a href={o.url} className={available(o) ? 'buy' : 'back'}>
            {available(o) ? '사러 가기' : '몰 보기'}
          </a>
        </div>
      ))}
      <Actions target={target} />
    </>
  )
}
