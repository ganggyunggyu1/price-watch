/// <reference types="vite/client" />
import workerUrl from './sw.ts?worker&url'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { List } from './pages/list'
import { Item } from './pages/item'
import { Add } from './pages/add'
import { Perks } from './pages/perks'
import './style.css'

const client = new QueryClient()
const { pathname } = location
const add = pathname === '/add' || pathname === '/perks'
const Page = pathname === '/perks' ? Perks : add ? Add : pathname.startsWith('/items/') ? Item : List
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}>
    <main>
      <Page />
    </main>
    <nav>
      <a href="/" aria-current={!add ? 'page' : undefined}>
        <svg viewBox="0 0 24 24">
          <path d="M3 5h18M3 12h18M3 19h12" />
        </svg>
        살 것 목록
      </a>
      <a href="/add" aria-current={add ? 'page' : undefined}>
        <svg viewBox="0 0 24 24">
          <path d="M12 3v18M3 12h18" />
        </svg>
        담기
      </a>
    </nav>
  </QueryClientProvider>
)
if ('serviceWorker' in navigator && import.meta.env.PROD)
  navigator.serviceWorker.register(workerUrl, { type: 'module' }).catch(console.error)
