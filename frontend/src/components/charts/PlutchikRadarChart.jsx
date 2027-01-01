import { useId, useState } from 'react'

export const PLUTCHIK_EMOTIONS = [
  'anticipation',
  'joy',
  'trust',
  'surprise',
  'fear',
  'sadness',
  'disgust',
  'anger',
]

const EMOTION_HINTS = {
  anticipation: 'Forward-looking expectation, product curiosity, and launch momentum.',
  joy: 'Positive delight, celebration, and lifestyle warmth.',
  trust: 'Credibility, proof points, and expert or community reassurance.',
  surprise: 'Unexpected hooks, novelty, and pattern interrupts.',
  fear: 'Urgency, risk-aversion, or FOMO framing.',
  sadness: 'Empathetic pain-point reflection or scarcity.',
  disgust: 'Rejection of poor quality or status-quo friction.',
  anger: 'Strong stance against problems or industry norms.',
}

export default function PlutchikRadarChart({
  domainName,
  domainDistribution = {},
  briefDistribution = null,
}) {
  const titleId = useId()
  const descId = useId()
  const [activeEmotion, setActiveEmotion] = useState(null)

  const size = 360
  const center = size / 2
  const radius = 122

  const values = PLUTCHIK_EMOTIONS.map((emo) => ({
    emotion: emo,
    domain: (domainDistribution?.[emo] || 0) * 100,
    brief: briefDistribution ? (briefDistribution?.[emo] || 0) * 100 : null,
  }))

  const peakVal = Math.max(
    25,
    ...values.map((v) => Math.max(v.domain, v.brief ?? 0))
  )
  const scaleMax = Math.ceil(peakVal / 5) * 5

  const getPoint = (idx, pct) => {
    const angle = (Math.PI * 2 * idx) / PLUTCHIK_EMOTIONS.length - Math.PI / 2
    const r = (Math.min(pct, scaleMax) / scaleMax) * radius
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
    }
  }

  const getAxisEnd = (idx, mult = 1) => {
    const angle = (Math.PI * 2 * idx) / PLUTCHIK_EMOTIONS.length - Math.PI / 2
    return {
      x: center + radius * mult * Math.cos(angle),
      y: center + radius * mult * Math.sin(angle),
    }
  }

  const domainPolygon = values
    .map((v, i) => {
      const p = getPoint(i, v.domain)
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
    })
    .join(' ')

  const briefPolygon = briefDistribution
    ? values
        .map((v, i) => {
          const p = getPoint(i, v.brief ?? 0)
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
        })
        .join(' ')
    : null

  const activeItem = values.find((v) => v.emotion === activeEmotion) || null

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Large Dark Chromatic Radar Stage */}
      <div className="sw-dark-card flex flex-col items-center justify-between p-5 lg:col-span-6">
        <div className="flex w-full flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono text-[11px] font-semibold text-cyan-300">
            PLUTCHIK 8-EMOTION RADAR
          </span>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-300">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" aria-hidden="true" />
              {domainName}
            </span>
            {briefDistribution && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-violet-300">
                <span className="h-2.5 w-2.5 rounded-xs border border-violet-300 bg-violet-500" aria-hidden="true" />
                Brief
              </span>
            )}
          </div>
        </div>

        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="sw-chart-reveal my-2 h-80 w-80 max-w-full sm:h-96 sm:w-96"
          role="img"
          aria-labelledby={`${titleId} ${descId}`}
        >
          <title id={titleId}>
            Plutchik 8-emotion profile for {domainName}
            {briefDistribution ? ' compared against campaign brief' : ''}
          </title>
          <desc id={descId}>
            Eight-axis radar comparing emotion distribution percentages across anticipation, joy, trust, surprise, fear, sadness, disgust, and anger.
          </desc>

          {/* Concentric rings */}
          {[0.25, 0.5, 0.75, 1].map((ring) => {
            const pts = PLUTCHIK_EMOTIONS.map((_, idx) => {
              const p = getAxisEnd(idx, ring)
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
            }).join(' ')
            return (
              <polygon
                key={ring}
                points={pts}
                fill="none"
                stroke="#2E2554"
                strokeWidth="1"
              />
            )
          })}

          {/* Spokes & Labels */}
          {values.map((v, idx) => {
            const end = getAxisEnd(idx, 1)
            const labelPos = getAxisEnd(idx, 1.2)
            const isHighlighted = activeEmotion === v.emotion
            return (
              <g key={v.emotion}>
                <line
                  x1={center}
                  y1={center}
                  x2={end.x}
                  y2={end.y}
                  stroke={isHighlighted ? '#22D3EE' : '#2E2554'}
                  strokeWidth={isHighlighted ? '1.5' : '1'}
                />
                <text
                  x={labelPos.x}
                  y={labelPos.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className={`text-[11px] font-semibold capitalize ${
                    isHighlighted ? 'fill-cyan-300' : 'fill-slate-200'
                  }`}
                >
                  {v.emotion}
                </text>
              </g>
            )
          })}

          {/* Domain Polygon (Cyan) */}
          <polygon
            points={domainPolygon}
            fill="rgba(34, 211, 238, 0.18)"
            stroke="#22D3EE"
            strokeWidth="2.2"
          />

          {/* Brief Polygon (Electric Violet) */}
          {briefPolygon && (
            <polygon
              points={briefPolygon}
              fill="rgba(139, 92, 246, 0.24)"
              stroke="#A78BFA"
              strokeWidth="2.2"
              strokeDasharray="5 3"
            />
          )}

          {/* Interactive Vertex Points */}
          {values.map((v, idx) => {
            const dp = getPoint(idx, v.domain)
            const bp = v.brief !== null ? getPoint(idx, v.brief) : null
            return (
              <g key={`pt-${v.emotion}`}>
                <circle
                  cx={dp.x}
                  cy={dp.y}
                  r={activeEmotion === v.emotion ? 5.5 : 4}
                  fill="#22D3EE"
                  stroke="#100D24"
                  strokeWidth="1.5"
                />
                {bp && (
                  <rect
                    x={bp.x - 3.5}
                    y={bp.y - 3.5}
                    width="7"
                    height="7"
                    rx="1.5"
                    fill="#A78BFA"
                    stroke="#100D24"
                    strokeWidth="1.4"
                  />
                )}
                <circle
                  cx={dp.x}
                  cy={dp.y}
                  r="13"
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-label={`${v.emotion}: ${domainName} ${v.domain.toFixed(1)}%${
                    v.brief !== null ? `, Brief ${v.brief.toFixed(1)}%` : ''
                  }`}
                  className="cursor-pointer focus:outline-none"
                  onMouseEnter={() => setActiveEmotion(v.emotion)}
                  onMouseLeave={() => setActiveEmotion(null)}
                  onFocus={() => setActiveEmotion(v.emotion)}
                  onBlur={() => setActiveEmotion(null)}
                />
              </g>
            )
          })}
        </svg>

        {/* Interactive Explanatory Tooltip Box */}
        <div className="w-full rounded-xl border border-[#2E2554] bg-[#100D24] px-3.5 py-2.5 text-xs">
          {activeItem ? (
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                <span className="font-bold capitalize text-cyan-300">{activeItem.emotion}</span>
                <span className="text-slate-200 tabular-nums">
                  {domainName}: {activeItem.domain.toFixed(1)}%
                  {activeItem.brief !== null ? ` · Brief: ${activeItem.brief.toFixed(1)}%` : ''}
                </span>
              </div>
              <p className="text-[11px] text-slate-300">{EMOTION_HINTS[activeItem.emotion]}</p>
            </div>
          ) : (
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Hover or Tab across radar nodes to inspect emotion signals</span>
              <span className="font-mono text-cyan-300">Max {scaleMax}%</span>
            </div>
          )}
        </div>
      </div>

      {/* Emotion Distribution Comparison Bars */}
      <div className="space-y-2.5 lg:col-span-6">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-[#100D24]">
            Emotion Distribution Breakdown
          </span>
          <span className="text-[11px] text-slate-600">
            {briefDistribution
              ? `${domainName} corpus vs. scored brief`
              : `${domainName} sequential token share`}
          </span>
        </div>

        <div className="space-y-2">
          {values.map((v) => {
            const delta = v.brief !== null ? v.brief - v.domain : null
            const isHighlighted = activeEmotion === v.emotion
            return (
              <div
                key={v.emotion}
                onMouseEnter={() => setActiveEmotion(v.emotion)}
                onMouseLeave={() => setActiveEmotion(null)}
                className={`rounded-xl border px-3.5 py-2.5 transition-colors ${
                  isHighlighted
                    ? 'border-violet-400 bg-violet-50/70'
                    : 'border-[#E4DDF4] bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold capitalize text-[#100D24]">
                    {v.emotion}
                  </span>
                  <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
                    <span className="font-semibold text-cyan-800">
                      {domainName}: {v.domain.toFixed(1)}%
                    </span>
                    {v.brief !== null && (
                      <>
                        <span className="font-semibold text-violet-800">
                          Brief: {v.brief.toFixed(1)}%
                        </span>
                        <span
                          className={
                            Math.abs(delta) < 3
                              ? 'font-semibold text-emerald-700'
                              : 'text-slate-600'
                          }
                        >
                          ({delta >= 0 ? '+' : ''}
                          {delta.toFixed(1)}pp)
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-1.5 space-y-1">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#F0ECF9]">
                    <div
                      className="h-full rounded-full bg-cyan-500 transition-[width] duration-200"
                      style={{ width: `${Math.min(100, (v.domain / scaleMax) * 100)}%` }}
                    />
                  </div>
                  {v.brief !== null && (
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F0ECF9]">
                      <div
                        className="h-full rounded-full bg-violet-600 transition-[width] duration-200"
                        style={{ width: `${Math.min(100, (v.brief / scaleMax) * 100)}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
