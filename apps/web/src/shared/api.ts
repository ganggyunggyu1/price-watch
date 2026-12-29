import axios from 'axios'
import { useQuery } from '@tanstack/react-query'
import type { ItemList } from '@price-watch/core'
export const api = axios.create({ baseURL: '/api', timeout: 15000 })
export const useData = <T>(path: string) =>
  useQuery({
    queryKey: [path],
    queryFn: async () => (await api.get<T>(path)).data,
    retry: 1,
    refetchInterval: 60000
  })
export const useItems = () => useData<ItemList>('/items')
