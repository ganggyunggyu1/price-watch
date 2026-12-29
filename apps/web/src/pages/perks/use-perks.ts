import type { FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api } from '../../shared'
export const usePerks = (refetch: () => Promise<unknown>) => {
  const { mutate, isPending, isError } = useMutation({
    mutationFn: async (value: HTMLFormElement | number) => {
      if (typeof value === 'number') return api.delete('/perks/' + value)
      const fields = Object.fromEntries(new FormData(value))
      const { mall, kind, unit, discount, minimum, cap, end } = fields
      await api.post('/perks', {
        mall,
        kind,
        [String(unit)]: Number(discount),
        minimum: minimum ? Number(minimum) : undefined,
        cap: cap ? Number(cap) : undefined,
        expiresAt: end ? Date.parse(end + 'T23:59:59.999+09:00') : undefined
      })
      value.reset()
    },
    onSuccess: async () => {
      await refetch()
    }
  })
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    mutate(e.currentTarget)
  }
  const remove = (id: number) => () => {
    if (confirm('이 혜택을 지울까요?')) mutate(id)
  }

  return { submit, remove, isPending, isError }
}
