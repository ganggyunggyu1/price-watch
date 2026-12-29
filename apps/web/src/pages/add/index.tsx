import { useState, type FormEvent } from 'react'
import { api, useItems } from '../../shared'
import { Fields } from './fields'
import type { Link } from './save'

export const Add = () => {
  const { data, error } = useItems()
  const [link, setLink] = useState<Link>()
  const [busy, setBusy] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const reset = () => {
    setLink(undefined)
    setInvalid(false)
  }
  const parse = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const text = String(new FormData(e.currentTarget).get('text'))
    reset()
    setBusy(true)
    try {
      const { data } = await api.post<Link>('/intake/parse', { text })
      if (!data?.url) throw Error()
      setLink(data)
    } catch {
      const url = text.match(/https?:\/\/[^\s<>"]+/i)?.[0]
      if (url && URL.canParse(url)) setLink({ url, mall: 'other', productId: null, title: '', auto: false })
      else setInvalid(true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <header>
        <h1>담기</h1>
        <a href="/perks">내 카드·쿠폰·멤버십 ›</a>
      </header>
      <form onSubmit={parse}>
        <label>
          상품 주소
          <textarea
            name="text"
            rows={2}
            required
            placeholder="주소 붙여넣기"
            onChange={reset}
            readOnly={busy}
          />
        </label>
        {!link && (
          <button className="solid" disabled={busy}>
            주소 확인
          </button>
        )}
      </form>
      {invalid && <p role="alert">상품 주소를 다시 확인해 주세요.</p>}
      {error && <p role="alert">목록을 불러오지 못했어요.</p>}
      {link && data && <Fields link={link} items={data} />}
    </>
  )
}
