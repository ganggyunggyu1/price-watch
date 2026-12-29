import { usePerks } from './use-perks'
import type { PerkList } from '@price-watch/core'
import { useData, useItems, mallName, MALLS, won, date } from '../../shared'

const KINDS = { card: '카드', coupon: '쿠폰', membership: '멤버십' }
export const Perks = () => {
  const { data, refetch, error } = useData<PerkList>('/perks')
  const { data: items } = useItems()
  const malls = new Set([
    ...Object.keys(MALLS),
    ...(items?.flatMap((i) => i.offers.map((o) => o.mall)) ?? [])
  ])
  const { submit, remove, isPending, isError } = usePerks(refetch)
  const number = { inputMode: 'numeric', type: 'number', min: 0, max: 1000000000000 } as const
  return (
    <>
      <a className="back" href="/add">
        ‹ 담기
      </a>
      <h1>내 카드·쿠폰·멤버십</h1>
      {data?.map((p) => (
        <article className="row py-2" key={p.id}>
          <div>
            {mallName(p.mall)} · {KINDS[p.kind]} · {p.percent ? p.percent + '%' : won(p.amount)}
            <p className="muted">{p.expiresAt ? date(p.expiresAt) + '까지' : ''}</p>
          </div>
          <button disabled={isPending} onClick={remove(p.id)}>
            삭제
          </button>
        </article>
      ))}
      <form onSubmit={submit}>
        <label>
          쇼핑몰
          <select name="mall">
            {[...malls].map((m) => (
              <option key={m} value={m}>
                {mallName(m)}
              </option>
            ))}
          </select>
        </label>
        <label>
          혜택
          <select name="kind">
            {Object.entries(KINDS).map(([key, text]) => (
              <option value={key} key={key}>
                {text}
              </option>
            ))}
          </select>
        </label>
        <div className="row">
          <label>
            할인
            <input name="discount" required {...number} />
          </label>
          <label>
            단위
            <select name="unit">
              <option value="amount">원</option>
              <option value="percent">%</option>
            </select>
          </label>
        </div>
        <div className="row">
          <label>
            최소 결제액
            <input name="minimum" placeholder="원" {...number} />
          </label>
          <label>
            최대 할인
            <input name="cap" placeholder="원" {...number} />
          </label>
        </div>
        <label>
          끝나는 날<input name="end" type="date" />
        </label>
        <button className="solid" disabled={isPending}>
          혜택 추가
        </button>
        {isError && <p role="alert">금액과 할인율을 확인해 주세요.</p>}
        {error && <p role="alert">혜택을 불러오지 못했어요.</p>}
      </form>
    </>
  )
}
