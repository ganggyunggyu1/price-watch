import { mallName } from '../../shared'
import type { ItemDetail } from '@price-watch/core'
import { useItems, ranked, won, available, change, date, reached, gap, latest, status } from '../../shared'
import { Notifications } from './notifications'

const Row = ({ item }: { item: ItemDetail }) => {
  const [best] = ranked(item)
  const price = best && available(best) ? latest(best)?.payment : undefined
  return (
    <article>
      <a className="block py-5" href={'/items/' + item.id}>
        <div className="row">
          <h2 className="truncate">{item.name}</h2>
          <span aria-hidden="true">›</span>
        </div>
        <div className="row mt-1">
          <strong>{price == null ? (best ? status(best) : '확인 전') : won(price)}</strong>
          <span className="truncate">{best && mallName(best.mall)}</span>
        </div>
        <p className={reached(item) ? 'hit' : ''}>{gap(item.target, price)}</p>
        <div className="row mt-2 muted">
          <span>담은 날 대비 {change(item, price)}</span>
          <span>{best?.checkedAt ? date(best.checkedAt, true) + ' 확인' : '확인 전'}</span>
        </div>
      </a>
    </article>
  )
}
export const List = () => {
  const { data, error } = useItems()
  if (!data) return <p>{error ? '목록을 불러오지 못했어요' : '불러오는 중이에요'}</p>
  const sorted = [...data].sort((a, b) => Number(reached(b)) - Number(reached(a)))
  return (
    <>
      <header>
        <h1>살 것 목록</h1>
        <Notifications />
      </header>
      {sorted.length ? (
        sorted.map((item) => <Row key={item.id} item={item} />)
      ) : (
        <div className="empty">
          <a className="solid" href="/add">
            담기
          </a>
        </div>
      )}
    </>
  )
}
