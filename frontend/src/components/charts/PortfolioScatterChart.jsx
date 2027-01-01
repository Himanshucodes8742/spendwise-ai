import { useId, useState } from 'react'
import { formatINR } from '../../utils/storage'

export default function PortfolioScatterChart({
  candidates = [],
  selectedCreators = [],
  totalBudgetInr = 0,
}) {
  const titleId = useId()
  const descId = useId()
  const [focusedCreator, setFocusedCreator] = useState(null)

  const selectedNames = new Set(selectedCreators.map((c) => c.name))
  const selectedByName = new Map(selectedCreators.map((c) => [c.name, c]))

  const points = candidates.map((cand) => {
    const sel = selectedByName.get(cand.name)
    const engagement = sel
      ? (Number(sel.predicted_likes) || 0) + (Number(sel.predicted_comments) || 0)
      : null
    return {
      name: cand.name,
      costInr: Number(cand.cost_inr) || 0,
      followers: Number(cand.user_followers) || 0,
      sponsored: Number(cand.sponsored) === 1,
      selected: selectedNames.has(cand.name),
      likes: sel ? Number(sel.predicted_likes) || 0 : null,
      comments: sel ? Number(sel.predicted_comments) || 0 : null,
      engagement,
    }
  })

  if (points.length === 0) return null

  const maxCost = Math.max(Number(totalBudgetInr) || 1, ...points.map((p) => p.costInr), 10000)
  const maxEngagement = Math.max(100, ...points.map((p) => p.engagement ?? 0))

  const width = 560
  const height = 246
  const padL = 56
  const padR = 24
  const padT = 22
  const padB = 38
  const plotW = width - padL - padR
  const plotH = height - padT - padB

  const xFor = (cost) => padL + (cost / maxCost) * plotW
  const yFor = (eng) =>
    eng === null ? padT + plotH - 8 : padT + plotH - (eng / (maxEngagement * 1.12)) * plotH

  const activePoint = points.find((p) => p.name === focusedCreator) || null

  return (
    <div className="sw-dark-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono text-[11px] font-semibold text-cyan-300">
          CREATOR FEE VS PREDICTED ENGAGEMENT SCATTER
        </span>
        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" aria-hidden="true" />
            Selected Optimal
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-300">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-violet-400 bg-[#100D24]" aria-hidden="true" />
            Unselected Candidate
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="sw-chart-reveal mt-2 h-auto w-full"
        role="img"
        aria-labelledby={`${titleId} ${descId}`}
      >
        <title id={titleId}>Creator Fee vs Predicted Engagement Scatter Plot</title>
        <desc id={descId}>
          Scatter chart plotting creator quote fee in INR on the horizontal axis against ML predicted engagement for optimal selected creators, with unselected candidates plotted along the candidate baseline.
        </desc>

        {[0, 0.5, 1].map((step) => {
          const y = padT + plotH * (1 - step)
          const labelVal = Math.round(maxEngagement * 1.12 * step)
          return (
            <g key={step}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#2E2554" strokeWidth="1" />
              <text
                x={padL - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-400 font-mono text-[9px]"
              >
                {labelVal.toLocaleString('en-IN')}
              </text>
            </g>
          )
        })}

        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#4C3F82" strokeWidth="1" />
        <line x1={padL} y1={padT + plotH} x2={width - padR} y2={padT + plotH} stroke="#4C3F82" strokeWidth="1" />

        {[0, 0.5, 1].map((step) => {
          const cost = Math.round(maxCost * step)
          const x = xFor(cost)
          return (
            <text
              key={step}
              x={x}
              y={height - 12}
              textAnchor="middle"
              className="fill-slate-400 font-mono text-[9px]"
            >
              {formatINR(cost)}
            </text>
          )
        })}

        {points.map((pt) => {
          const cx = xFor(pt.costInr)
          const cy = yFor(pt.engagement)
          const r = pt.selected
            ? Math.min(11, Math.max(6.5, Math.log10(Math.max(100, pt.followers)) * 1.65))
            : 5
          const isFocused = focusedCreator === pt.name
          return (
            <g key={pt.name}>
              {isFocused && (
                <>
                  <line x1={cx} y1={padT} x2={cx} y2={padT + plotH} stroke="#22D3EE" strokeDasharray="3 3" strokeWidth="1" />
                  <circle cx={cx} cy={cy} r={r + 4.5} fill="none" stroke="#22D3EE" strokeWidth="2" />
                </>
              )}
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill={pt.selected ? '#34D399' : '#100D24'}
                stroke={pt.selected ? '#065F46' : '#A78BFA'}
                strokeWidth={pt.selected ? 1.5 : 2}
                tabIndex={0}
                role="button"
                aria-label={`${pt.name}: ${formatINR(pt.costInr)}, ${
                  pt.selected
                    ? `Selected, ${pt.engagement?.toLocaleString('en-IN')} predicted likes and comments`
                    : `Unselected, ${pt.followers.toLocaleString('en-IN')} followers`
                }`}
                className="cursor-pointer focus:outline-none"
                onMouseEnter={() => setFocusedCreator(pt.name)}
                onMouseLeave={() => setFocusedCreator(null)}
                onFocus={() => setFocusedCreator(pt.name)}
                onBlur={() => setFocusedCreator(null)}
              />
            </g>
          )
        })}
      </svg>

      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[#2E2554] pt-2 text-[11px] text-slate-300">
        {activePoint ? (
          <span className="font-mono">
            <strong className="font-sans text-white">{activePoint.name}</strong> ·{' '}
            <span className="text-emerald-300">{formatINR(activePoint.costInr)}</span> ·{' '}
            {activePoint.followers.toLocaleString('en-IN')} followers
            {activePoint.selected
              ? ` · ML Est: ${activePoint.likes} likes + ${activePoint.comments} comments`
              : ' · Not in optimal subset'}
          </span>
        ) : (
          <span>Hover or Tab across creator markers to inspect fee efficiency</span>
        )}
      </div>
    </div>
  )
}
