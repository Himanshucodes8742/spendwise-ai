import { useId } from 'react'
import { formatINR } from '../../utils/storage'

const SEGMENT_COLORS = [
  '#8B5CF6', // Electric Violet
  '#22D3EE', // Cyan
  '#34D399', // Emerald
  '#FB7185', // Coral
  '#FBBF24', // Amber
  '#A78BFA', // Soft Violet
]

export default function BudgetAllocationCharts({
  selectedCreators = [],
  totalSpendInr = 0,
  remainingBudgetInr = 0,
}) {
  const titleId = useId()
  const descId = useId()

  const totalBudget = Math.max(1, (Number(totalSpendInr) || 0) + (Number(remainingBudgetInr) || 0))
  const segments = [
    ...selectedCreators.map((c, idx) => ({
      label: c.name,
      amount: Number(c.cost_inr) || 0,
      pct: ((Number(c.cost_inr) || 0) / totalBudget) * 100,
      color: SEGMENT_COLORS[idx % SEGMENT_COLORS.length],
      isBuffer: false,
    })),
    ...(Number(remainingBudgetInr) > 0
      ? [
          {
            label: 'Unallocated Buffer',
            amount: Number(remainingBudgetInr),
            pct: (Number(remainingBudgetInr) / totalBudget) * 100,
            color: '#CBD5E1',
            isBuffer: true,
          },
        ]
      : []),
  ]

  if (segments.length === 0) return null

  const r = 42
  const circumference = 2 * Math.PI * r
  let offsetAcc = 0

  return (
    <div className="grid gap-4 rounded-xl border border-[#E4DDF4] bg-[#F7F5FC] p-4 sm:grid-cols-12">
      {/* Donut */}
      <div className="flex flex-col items-center justify-center sm:col-span-4">
        <svg
          viewBox="0 0 120 120"
          className="sw-chart-reveal h-36 w-36"
          role="img"
          aria-labelledby={`${titleId} ${descId}`}
        >
          <title id={titleId}>Budget Allocation Breakdown</title>
          <desc id={descId}>
            Donut chart showing INR budget split across {selectedCreators.length} selected creators and remaining buffer.
          </desc>
          <g transform="rotate(-90 60 60)">
            {segments.map((seg) => {
              const dash = (seg.pct / 100) * circumference
              const el = (
                <circle
                  key={seg.label}
                  cx="60"
                  cy="60"
                  r={r}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="15"
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={-offsetAcc}
                />
              )
              offsetAcc += dash
              return el
            })}
          </g>
          <text
            x="60"
            y="56"
            textAnchor="middle"
            className="fill-[#100D24] font-mono text-[13px] font-bold"
          >
            {Math.round(((Number(totalSpendInr) || 0) / totalBudget) * 100)}%
          </text>
          <text x="60" y="70" textAnchor="middle" className="fill-slate-600 text-[9px] font-medium">
            allocated
          </text>
        </svg>
      </div>

      {/* Stacked Horizontal Bar + Legend */}
      <div className="flex flex-col justify-center space-y-3 sm:col-span-8">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-[#100D24]">
            Chromatic INR Allocation Split
          </span>
          <span className="font-mono text-[11px] font-semibold text-violet-900 tabular-nums">
            {formatINR(totalSpendInr)} / {formatINR(totalBudget)}
          </span>
        </div>

        <div
          className="flex h-3.5 w-full overflow-hidden rounded-full bg-white ring-1 ring-[#E4DDF4]"
          aria-hidden="true"
        >
          {segments.map((seg) => (
            <div
              key={seg.label}
              style={{ width: `${seg.pct}%`, backgroundColor: seg.color }}
              title={`${seg.label}: ${formatINR(seg.amount)} (${seg.pct.toFixed(1)}%)`}
            />
          ))}
        </div>

        <ul className="grid gap-1.5 sm:grid-cols-2">
          {segments.map((seg) => (
            <li
              key={seg.label}
              className="flex items-center justify-between gap-2 rounded-lg border border-[#E4DDF4] bg-white px-2.5 py-1.5 text-[11px]"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-xs"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="truncate font-medium text-slate-800">{seg.label}</span>
              </span>
              <span className="shrink-0 font-mono font-semibold text-[#100D24] tabular-nums">
                {formatINR(seg.amount)} ({seg.pct.toFixed(0)}%)
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
