import { useId } from 'react'

export default function ModelEvaluationChart({ mlEval }) {
  const titleId = useId()
  const descId = useId()

  if (!mlEval?.targets) return null

  const rows = ['likes', 'comments']
    .map((targetKey) => {
      const target = mlEval.targets[targetKey]
      if (!target) return null
      const v2Name = target.v2_selected_model
      const v1Name =
        target.v1_model_name ||
        Object.keys(target.candidates || {}).find((k) => k.includes('v1'))
      const v2Cand = target.candidates?.[v2Name] || {}
      const v1Cand = (v1Name && target.candidates?.[v1Name]) || null
      return {
        targetKey,
        v2Name,
        v2Overall: v2Cand.overall || {},
        v2Cv: v2Cand.group_cv_5fold || {},
        v1Overall: v1Cand?.overall || null,
        delta: target.delta_vs_v1?.rmsle_change,
      }
    })
    .filter(Boolean)

  if (rows.length === 0) return null

  const maxRmsle = Math.max(
    1,
    ...rows.flatMap((r) => [
      Number(r.v2Overall.rmsle) || 0,
      Number(r.v1Overall?.rmsle) || 0,
      Number(r.v2Cv.cv_rmsle_mean) || 0,
    ])
  )

  return (
    <div className="space-y-5">
      {/* Dark Chromatic Benchmark Bars */}
      <div className="sw-dark-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono text-[11px] font-semibold text-cyan-300">
            ZENODO V1 VS V2 RMSLE BENCHMARK (LOWER IS BETTER)
          </span>
          <div className="flex flex-wrap items-center gap-4 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-cyan-300">
              <span className="h-2.5 w-2.5 rounded-xs bg-cyan-400" aria-hidden="true" />
              V2 Test RMSLE
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-violet-300">
              <span className="h-2.5 w-2.5 rounded-xs bg-violet-400" aria-hidden="true" />
              5-Fold GroupCV Mean
            </span>
            {rows.some((r) => r.v1Overall?.rmsle !== undefined) && (
              <span className="inline-flex items-center gap-1.5 font-medium text-amber-300">
                <span className="h-2.5 w-2.5 rounded-xs border border-amber-400 bg-amber-400/30" aria-hidden="true" />
                V1 Baseline RMSLE
              </span>
            )}
          </div>
        </div>

        <svg
          viewBox="0 0 640 160"
          className="sw-chart-reveal mt-3 h-auto w-full"
          role="img"
          aria-labelledby={`${titleId} ${descId}`}
        >
          <title id={titleId}>Zenodo V1 vs V2 Model Evaluation RMSLE Comparison</title>
          <desc id={descId}>
            Horizontal bar comparison of Test RMSLE and 5-fold GroupCV RMSLE for likes and comments prediction models.
          </desc>

          {rows.map((r, idx) => {
            const yBase = 16 + idx * 74
            const barMaxW = 370
            const v2Val = Number(r.v2Overall.rmsle) || 0
            const cvVal = Number(r.v2Cv.cv_rmsle_mean) || 0
            const v1Val =
              r.v1Overall?.rmsle !== undefined ? Number(r.v1Overall.rmsle) : null

            return (
              <g key={r.targetKey}>
                <text x="8" y={yBase + 16} className="fill-white text-[12px] font-bold capitalize">
                  {r.targetKey}
                </text>
                <text x="8" y={yBase + 32} className="fill-emerald-300 font-mono text-[10px]">
                  {r.delta ? `Δ ${r.delta}` : 'V2'}
                </text>

                {/* V2 Test Bar */}
                <rect
                  x="132"
                  y={yBase + 4}
                  width={Math.max(4, (v2Val / maxRmsle) * barMaxW)}
                  height="12"
                  rx="3"
                  fill="#22D3EE"
                />
                <text
                  x={140 + Math.max(4, (v2Val / maxRmsle) * barMaxW)}
                  y={yBase + 14}
                  className="fill-cyan-200 font-mono text-[10px] font-semibold"
                >
                  {v2Val.toFixed(4)}
                </text>

                {/* CV Mean Bar */}
                <rect
                  x="132"
                  y={yBase + 21}
                  width={Math.max(4, (cvVal / maxRmsle) * barMaxW)}
                  height="12"
                  rx="3"
                  fill="#8B5CF6"
                />
                <text
                  x={140 + Math.max(4, (cvVal / maxRmsle) * barMaxW)}
                  y={yBase + 31}
                  className="fill-violet-200 font-mono text-[10px]"
                >
                  {cvVal.toFixed(4)} (±{Number(r.v2Cv.cv_rmsle_std || 0).toFixed(4)})
                </text>

                {/* V1 Bar */}
                {v1Val !== null && (
                  <>
                    <rect
                      x="132"
                      y={yBase + 38}
                      width={Math.max(4, (v1Val / maxRmsle) * barMaxW)}
                      height="10"
                      rx="3"
                      fill="rgba(251, 191, 36, 0.28)"
                      stroke="#FBBF24"
                      strokeWidth="1"
                      strokeDasharray="3 2"
                    />
                    <text
                      x={140 + Math.max(4, (v1Val / maxRmsle) * barMaxW)}
                      y={yBase + 47}
                      className="fill-amber-200 font-mono text-[10px]"
                    >
                      {v1Val.toFixed(4)} (V1)
                    </text>
                  </>
                )}
              </g>
            )
          })}
        </svg>
      </div>

      {/* Accessible Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] text-left text-xs">
          <caption className="sr-only">
            Zenodo Quantitative Engagement Benchmark comparing V1 preserved baseline and V2 regularized models
          </caption>
          <thead className="border-b border-[#E4DDF4] text-[11px] font-semibold uppercase text-slate-500">
            <tr>
              <th scope="col" className="py-2.5 pr-4">Target</th>
              <th scope="col" className="py-2.5 pr-4">Selected Model (V2)</th>
              <th scope="col" className="py-2.5 pr-4">Test MAE</th>
              <th scope="col" className="py-2.5 pr-4">Test RMSE</th>
              <th scope="col" className="py-2.5 pr-4">Test RMSLE (vs V1)</th>
              <th scope="col" className="py-2.5 pr-4">5-Fold GroupCV RMSLE</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-violet-50 text-slate-800">
            {rows.map((r) => (
              <tr key={r.targetKey}>
                <td className="py-3 pr-4 font-semibold capitalize text-[#100D24]">{r.targetKey}</td>
                <td className="py-3 pr-4 font-mono text-[11px] text-violet-900">{r.v2Name}</td>
                <td className="py-3 pr-4 font-mono tabular-nums">{r.v2Overall.mae}</td>
                <td className="py-3 pr-4 font-mono tabular-nums">{r.v2Overall.rmse}</td>
                <td className="py-3 pr-4 font-mono tabular-nums">
                  {r.v2Overall.rmsle}{' '}
                  {r.delta && <span className="font-semibold text-emerald-700">({r.delta})</span>}
                </td>
                <td className="py-3 pr-4 font-mono tabular-nums">
                  {r.v2Cv.cv_rmsle_mean} ± {r.v2Cv.cv_rmsle_std}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
