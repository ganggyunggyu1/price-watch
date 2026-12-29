import { expect, it } from 'vitest'
import { evaluate, checkout, baseline, type Observation, type Context } from '../../src'
const DAY = 86400000
const NOW = Date.UTC(2026, 11, 28, 15)
const point = (price: number, days = 0): Observation => ({
  price,
  at: NOW - days * DAY,
  shipping: 0,
  inStock: true,
  source: 'page',
  payment: price
})
const history = (days: number) => Array.from({ length: days }, (_, i) => point(10000, days - i))
const run = (price: number, overrides: Partial<Context> = {}) =>
  evaluate(
    {
      current: point(price),
      history: history(20),
      target: null,
      dropPercent: 10,
      disabled: [],
      misses: 0,
      ...overrides
    },
    NOW
  )
it('01 배송비와 유효한 혜택만 반영해 목표가만 울려요', () => {
  const perk = { kind: 'card' as const, mall: 'A', percent: 10, minimum: 10000, cap: 700 }
  const payment = checkout(
    10000,
    500,
    [perk, { ...perk, minimum: 10001 }, { ...perk, expiresAt: NOW - 1 }],
    NOW
  )
  expect(payment).toBe(9800)
  expect(run(10000, { current: { ...point(10000), payment }, target: 9800 }).rules).toEqual(['target'])
})
it('02 정가와 광고 할인율만 커져도 안 울려요', () => {
  expect(run(10000, { current: { ...point(10000), listPrice: 50000, discountRate: 80 } }).rules).toEqual([])
})
it('03 14일은 조용하고 15일이면 1% 최저만 울려요', () => {
  expect(run(9000, { history: history(14) }).rules).toEqual([])
  expect(run(9900, { history: history(15) }).rules).toEqual(['low'])
})
it('04 목표와 최저와 평소 10% 하락을 한 번에 울려요', () => {
  expect(run(9000, { target: 9000 }).rules).toEqual(['target', 'low', 'drop'])
})
it('05 46일간 올려 두고 내려도 최저의 105% 밖이면 안 울려요', () => {
  expect(run(8800, { history: [point(8000, 47), ...history(46)] }).rules).toEqual([])
})
it('06 최근 올렸다 돌아오면 표시만 하고 안 울려요', () => {
  const result = run(10000, { history: [...history(20), point(10600, 0.5)] })
  expect(result.rules).toEqual([])
  expect(result.reasons).toContain('올렸다 내린 값')
})
it('07 한 번 튄 값은 안 울리고 원래 값으로 돌아오면 버려요', () => {
  const first = run(5000, { target: 6000 })
  expect(first.rules).toEqual([])
  expect(first.pending?.at).toBe(NOW)
  expect(run(10000, { pending: first.pending }).pending).toBeUndefined()
})
it('08 급락 10분 뒤 같은 값이면 목표만 울려요', () => {
  const context = { history: history(1), target: 6000 }
  expect(run(5000, { ...context, pending: point(5000, 9 / 1440) }).rules).toEqual([])
  expect(run(5000, { ...context, pending: point(5000, 10 / 1440) }).rules).toEqual(['target'])
})
it('09 이름 옵션 수량이 바뀌면 모두 멈춰요', () => {
  for (const changed of [{ name: 'B' }, { option: 'B' }, { quantity: 2 }]) {
    const result = run(9000, {
      identity: { name: 'A', option: 'A', quantity: 1 },
      current: { ...point(9000), ...changed }
    })
    expect(result.status).toBe('review')
    expect(result.rules).toEqual([])
  }
})
it('10 품절 한 번은 조용하고 두 번 뒤 재입고만 울려요', () => {
  expect(run(10000, { misses: 1 }).rules).toEqual([])
  expect(run(10000, { misses: 2 }).rules).toEqual(['restock'])
  expect(run(8000, { current: { ...point(8000), inStock: false }, target: 9000 }).rules).toEqual([])
})
it('11 수동 값은 목표만 울리고 통계에는 안 들어가요', () => {
  const current = { ...point(8000), source: 'manual' as const }
  expect(run(8000, { current, target: 8000 }).rules).toEqual(['target'])
  expect(baseline([current], NOW).days).toBe(0)
})
it('12 이미 울린 목표는 다시 받기 전까지 안 울려요', () => {
  expect(run(10000, { target: 10000, disabled: ['target'] }).rules).toEqual([])
  expect(run(10000, { target: 10000 }).rules).toEqual(['target'])
})
