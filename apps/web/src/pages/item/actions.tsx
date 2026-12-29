import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api } from '../../shared'
export const Actions = ({ target }: { target: number | null }) => {
  const [editing, setEditing] = useState(false)
  const toggle = () => setEditing(!editing)
  const { mutate, isPending, isError, isSuccess, variables } = useMutation({
    mutationFn: async (price: number | undefined) =>
      price === undefined
        ? api.post(location.pathname + '/rearm')
        : api.patch(location.pathname, { target: price }),
    onSuccess: (_, price) => {
      if (price !== undefined) location.reload()
    }
  })
  const rearm = () => mutate(undefined)
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    mutate(Number(new FormData(e.currentTarget).get('target')))
  }
  return (
    <>
      <div className="row">
        <button onClick={toggle}>{editing ? '취소' : '목표가 고치기'}</button>
        <button disabled={isPending} onClick={rearm}>
          {isSuccess && variables === undefined ? '다시 켰어요' : '다시 받기'}
        </button>
      </div>
      {editing && (
        <form onSubmit={save}>
          <label>
            목표가
            <input
              name="target"
              inputMode="numeric"
              type="number"
              min="0"
              max="1000000000000"
              required
              defaultValue={target ?? ''}
            />
          </label>
          <button className="solid" disabled={isPending}>
            저장
          </button>
        </form>
      )}
      {isError && <p role="alert">변경하지 못했어요. 다시 시도해 주세요.</p>}
    </>
  )
}
