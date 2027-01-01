import { useId, useState } from 'react'

export default function FollowerSensitivityChart({ points = [], sponsored = 1 }) {
  const titleId = useId()
  const descId = useId()
  const [focusedIdx, setFocusedIdx] = useState(null)

  if (!points || points.length === 0) return null

  const width = 560
  const height = 228
  const padL = 52
  const padR = 24
  const padT = 22
  const padB = 34
  const plotW = width - padL - padR
  const plotH = height - padT - padB

  const maxLikes = Math.max(20, ...points.map((p) => p.predicted_likes))
  const xFor = (idx) =>
    points.length === 1 ? padL + plotW / 2 : padL + (idx / (points.length - 1)) * plotW
  const yFor = (val) => padT + plotH - (val / (maxLikes * 1.15)) * plotH

  const likesPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(p.predicted_likes).toFixed(1)}`)
    .join(' ')

  const areaPath = `${likesPath} L ${xFor(points.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${xFor(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`

  const commentsPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(p.predicted_comments).toFixed(1)}`)
    .join(' ')

  const activePoint = focusedIdx !== null ? points[focusedIdx] : null

  return (
    <div className="space-y-4">
      <div className="sw-dark-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono text-[11px] font-semibold text-cyan-300">
            ML FOLLOWER SENSITIVITY CURVE ({sponsored === 1 ? 'SPONSORED' : 'UNSPONSORED'})
          </span>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-cyan-300">
              <span className="h-2 w-3 rounded-xs bg-cyan-400" aria-hidden="true" />
              Predicted Likes
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-violet-300">
              <span className="h-0.5 w-3 border-t-2 border-dashed border-violet-400" aria-hidden="true" />
              Predicted Comments
            </span>
          </div>
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="sw-chart-reveal mt-2 h-auto w-full"
          role="img"
          aria-labelledby={`${titleId} ${descId}`}
        >
          <title id={titleId}>ML Follower Sensitivity Curve</title>
          <desc id={descId}>
            Line chart plotting predicted single-post likes and comments across follower tiers from {points[0]?.label} to {points[points.length - 1]?.label}.
          </desc>

          <defs>
            <linearGradient id="swLikesArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[0, 0.5, 1].map((step) => {
            const y = padT + plotH * (1 - step)
            const labelVal = Math.round(maxLikes * 1.15 * step)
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

          <path d={areaPath} fill="url(#swLikesArea)" />
          <path d={likesPath} fill="none" stroke="#22D3EE" strokeWidth="2.5" strokeLinecap="round" />
          <path
            d={commentsPath}
            fill="none"
            stroke="#A78BFA"
            strokeWidth="2"
            strokeDasharray="5 3"
            strokeLinecap="round"
          />

          {points.map((pt, idx) => {
            const cx = xFor(idx)
            const cyL = yFor(pt.predicted_likes)
            const cyC = yFor(pt.predicted_comments)
            const isFocused = focusedIdx === idx
            return (
              <g key={pt.followers}>
                <text
                  x={cx}
                  y={height - 10}
                  textAnchor="middle"
                  className={`font-mono text-[10px] ${
                    isFocused ? 'fill-cyan-300 font-bold' : 'fill-slate-400'
                  }`}
                >
                  {pt.label}
                </text>
                <circle
                  cx={cx}
                  cy={cyL}
                  r={isFocused ? 5.5 : 4}
                  fill="#22D3EE"
                  stroke="#100D24"
                  strokeWidth="1.5"
                />
                <rect
                  x={cx - 3}
                  y={cyC - 3}
                  width="6"
                  height="6"
                  rx="1"
                  fill="#A78BFA"
                  stroke="#100D24"
                  strokeWidth="1.2"
                />
                <circle
                  cx={cx}
                  cy={cyL}
                  r="14"
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-label={`${pt.label} followers: ${pt.predicted_likes} predicted likes, ${pt.predicted_comments} predicted comments`}
                  className="cursor-pointer focus:outline-none"
                  onMouseEnter={() => setFocusedIdx(idx)}
                  onMouseLeave={() => setFocusedIdx(null)}
                  onFocus={() => setFocusedIdx(idx)}
                  onBlur={() => setFocusedIdx(null)}
                />
              </g>
            )
          })}
        </svg>

        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[#2E2554] pt-2 text-[11px] text-slate-300">
          {activePoint ? (
            <span className="font-mono">
              <strong className="text-cyan-300">{activePoint.followers.toLocaleString('en-IN')}</strong> followers:{' '}
              {activePoint.predicted_likes.toLocaleString('en-IN')} likes ·{' '}
              {activePoint.predicted_comments.toLocaleString('en-IN')} comments
            </span>
          ) : (
            <span>Live predictions from POST /api/ml/predict (single-post likes &amp; comments only)</span>
          )}
        </div>
      </div>

      {/* Accessible Tabular Companion */}
      <div className="overflow-x-auto rounded-xl border border-[#E4DDF4] bg-white p-3">
        <table className="w-full text-left text-[11px]">
          <caption className="sr-only">Follower sensitivity ML predictions</caption>
          <thead className="border-b border-[#E4DDF4] text-slate-500 uppercase">
            <tr>
              <th scope="col" className="py-1.5 pr-3">Tier / Followers</th>
              <th scope="col" className="py-1.5 pr-3">ML Predicted Likes</th>
              <th scope="col" className="py-1.5 pr-3">ML Predicted Comments</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-violet-50 font-mono text-slate-800">
            {points.map((pt) => (
              <tr key={pt.followers}>
                <td className="py-1.5 pr-3 font-sans font-semibold text-[#100D24]">
                  {pt.label} ({pt.followers.toLocaleString('en-IN')})
                </td>
                <td className="py-1.5 pr-3 text-cyan-800 tabular-nums">
                  {pt.predicted_likes.toLocaleString('en-IN')}
                </td>
                <td className="py-1.5 pr-3 text-violet-800 tabular-nums">
                  {pt.predicted_comments.toLocaleString('en-IN')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
