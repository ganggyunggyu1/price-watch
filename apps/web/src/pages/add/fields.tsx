import { useState, type FormEvent, type ChangeEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import type { ItemList } from '@price-watch/core'
import { save, type Link } from './save'
import { mallName } from '../../shared'

export const Fields = ({ link, items }: { link: Link; items: ItemList }) => {
  const owner = items.find((i) => i.offers.some((o) => o.url === link.url))
  const [id, setId] = useState(owner?.id ?? 0)
  const selected = items.find((i) => i.id === id)
  const change = ({ target }: ChangeEvent<HTMLSelectElement>) => setId(Number(target.value))
  const { mutate, isPending, isError } = useMutation({
    mutationFn: (form: FormData) => save(link, items, form),
    onSuccess: () => location.assign('/')
  })
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    mutate(new FormData(e.currentTarget))
  }
  const money = { type: 'number', inputMode: 'numeric', min: 0, max: 1000000000000 } as const
  const other = link.mall === 'other'
  return (
    <form onSubmit={submit}>
      <div className="row">
        {other ? (
          <label>
            쇼핑몰
            <input name="mall" required pattern=".*\S.*" defaultValue={new URL(link.url).hostname} />
          </label>
        ) : (
          <>
            <b>{mallName(link.mall)}</b>
            <input type="hidden" name="mall" value={link.mall} />
          </>
        )}
        <span className="muted truncate">{link.productId ? '상품 번호 ' + link.productId : '번호 없음'}</span>
      </div>
      <label>
        묶을 물건
        <select disabled={!!owner} name="item" value={id} onChange={change}>
          <option value={0}>새 물건</option>
          {items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
      </label>
      {!selected && (
        <label>
          물건 이름
          <input name="name" required pattern=".*\S.*" defaultValue={link.title} />
        </label>
      )}
      {link.price === undefined ? (
        <label>
          지금 가격
          <input
            name="price"
            required={!link.auto}
            placeholder={link.auto ? '비우면 자동으로 확인해요' : '원'}
            {...money}
          />
        </label>
      ) : (
        <div className="row">
          <span className="muted">{link.inStock ? '지금 가격' : '지금 가격 · 품절'}</span>
          <b>{link.price.toLocaleString('ko-KR')}원</b>
        </div>
      )}
      <label>
        목표가
        <input
          key={id}
          name="target"
          required
          placeholder="원"
          defaultValue={selected?.target ?? (link.price ? Math.floor((link.price * 0.9) / 100) * 100 : '')}
          {...money}
        />
      </label>
      <button className="solid" disabled={isPending}>
        {owner ? '가격 갱신' : '담기'}
      </button>
      {isError && <p role="alert">저장하지 못했어요. 목록을 확인해 주세요.</p>}
    </form>
  )
}
