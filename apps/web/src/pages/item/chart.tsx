import { useState, type PointerEvent } from 'react'
import type { Observation } from '@price-watch/core'
import { DAY } from '@price-watch/core'
import { date, won } from '../../shared'
const periods = [30, 60, 90, Infinity]
const label = (days: number) => (isFinite(days) ? days / 30 + '개월' : '전체')
export const Chart = ({ prices, target }: { prices: Observation[]; target: number | null }) => {
  const [period, setPeriod] = useState(90)
  const [selected, setSelected] = useState<Observation>()
  const choose = (days: number) => () => {
    setPeriod(days)
    setSelected(undefined)
  }
  const rows = prices.filter((p) => p.inStock && p.at >= Date.now() - period * DAY)
  const values = rows.map((p) => p.payment)
  if (target !== null) values.push(target)
  const low = Math.min(...values),
    high = Math.max(...values)
  const start = rows[0]?.at,
    end = rows.at(-1)?.at ?? start
  const x = ({ at }: Observation) => (end === start ? 165 : 6 + (318 * (at - start)) / (end - start))
  const y = (v: number) => (high === low ? 62 : 108 - (92 * (v - low)) / (high - low))
  const auto = rows.filter((p) => p.source !== 'manual')
  const points = auto.map((p) => x(p) + ',' + y(p.payment)).join(' ')
  const inspect = ({ currentTarget, clientX }: PointerEvent<SVGSVGElement>) => {
    const { left, width } = currentTarget.getBoundingClientRect()
    const distance = (p: Observation) => Math.abs(x(p) - (330 * (clientX - left)) / width)
    setSelected(rows.reduce((a, b) => (distance(a) < distance(b) ? a : b)))
  }
  return (
    <section>
      <div className="periods">
        {periods.map((d) => (
          <button key={d} aria-pressed={period === d} onClick={choose(d)}>
            {label(d)}
          </button>
        ))}
      </div>
      <div className="row muted mt-3">
        <span>{selected ? date(selected.at, true) + ' · ' + won(selected.payment) : '결제 금액'}</span>
        <span>목표 {won(target)}</span>
      </div>
      {rows.length ? (
        <>
          <svg
            role="img"
            aria-label="결제 금액 추이"
            viewBox="0 0 330 124"
            className="w-full touch-pan-y"
            onPointerDown={inspect}
            onPointerMove={inspect}
          >
            {[16, 62, 108].map((v) => (
              <path key={v} d={'M0 ' + v + 'h330'} stroke="#dededb" />
            ))}
            {target !== null && <path d={'M0 ' + y(target) + 'h330'} stroke="#555" strokeDasharray="5 4" />}
            <polyline
              points={points}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.25"
              strokeLinejoin="round"
            />
            {rows.map((p, i) =>
              p.source === 'manual' || p === auto.at(-1) || p === selected ? (
                <circle key={i} cx={x(p)} cy={y(p.payment)} r={p === selected ? 5 : 3.5} />
              ) : null
            )}
          </svg>
          <div className="row muted">
            <span>{date(start)}</span>
            {start !== end && <span>{date(end)}</span>}
          </div>
        </>
      ) : (
        <p className="text-center py-12 muted">가격 기록이 없어요</p>
      )}
    </section>
  )
}
