import { formatAIProviderLabel } from '../utils/api'
import { SparklesIcon } from './Icons'

export function MLContextBanner({ mlContext }) {
  if (!mlContext) return null

  return (
    <div className="sw-dark-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-semibold text-cyan-300">
          ML ENGAGEMENT BASELINE EVIDENCE
        </span>
        <span className="rounded border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-200">
          {mlContext.source}
        </span>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <div>
          <span className="text-[11px] text-slate-400">Creator Inputs</span>
          <p className="mt-0.5 font-mono text-sm font-semibold text-white tabular-nums">
            {Number(mlContext.user_followers).toLocaleString('en-IN')} followers ·{' '}
            {mlContext.sponsored === 1 ? 'Sponsored (1)' : 'Unsponsored (0)'}
          </p>
        </div>
        <div>
          <span className="text-[11px] text-slate-400">ML-Predicted Likes</span>
          <p className="mt-0.5 font-mono text-lg font-bold text-cyan-300 tabular-nums">
            {Number(mlContext.predicted_likes).toLocaleString('en-IN')}
          </p>
        </div>
        <div>
          <span className="text-[11px] text-slate-400">ML-Predicted Comments</span>
          <p className="mt-0.5 font-mono text-lg font-bold text-violet-300 tabular-nums">
            {Number(mlContext.predicted_comments).toLocaleString('en-IN')}
          </p>
        </div>
      </div>
    </div>
  )
}

export function StrategicIntelligenceGrid({ aiAnalysis }) {
  if (!aiAnalysis?.analysis) return null
  const {
    analysis,
    model_used: modelUsed,
    provider_used: providerUsed = 'gemini',
    fallback_used: fallbackUsed = false,
    fallback_reason: fallbackReason = null,
    disclaimer,
  } = aiAnalysis
  const providerLabel = formatAIProviderLabel(providerUsed)

  const secondaryNarratives = [
    { title: 'Influencer Suitability', body: analysis.influencer_suitability, border: 'border-l-cyan-500' },
    { title: 'Audience Targeting', body: analysis.audience_targeting, border: 'border-l-violet-500' },
    { title: 'Budget Allocation Suggestions', body: analysis.budget_allocation_suggestions, border: 'border-l-emerald-500' },
    { title: 'Engagement Expectations', body: analysis.engagement_expectations, border: 'border-l-amber-400' },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SparklesIcon className="h-4 w-4 text-violet-600" />
          <h3 className="text-sm font-bold text-[#100D24]">
            Consolidated AI Recommendation Brief
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {fallbackUsed && (
            <span
              title={fallbackReason ? `Fallback trigger: ${fallbackReason}` : undefined}
              className="rounded border border-amber-300 bg-amber-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-950"
            >
              Fallback Active{fallbackReason ? ` (${fallbackReason})` : ''}
            </span>
          )}
          <span
            className={`rounded border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
              providerUsed === 'groq'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-violet-300 bg-violet-50 text-violet-900'
            }`}
          >
            {providerLabel} · {modelUsed}
          </span>
        </div>
      </div>

      {/* Consolidated Dark Thesis */}
      <article className="sw-dark-hero p-5">
        <span className="font-mono text-[10px] font-semibold tracking-wider text-cyan-300">
          CONSOLIDATED STRATEGY THESIS
        </span>
        <p className="mt-2 max-w-[74ch] text-sm leading-relaxed text-slate-100">
          {analysis.campaign_strategy}
        </p>
      </article>

      {/* Secondary Narrative Breakdown */}
      <div className="grid gap-4 md:grid-cols-2">
        {secondaryNarratives.map((card) => (
          <article key={card.title} className={`sw-panel border-l-4 ${card.border} p-4`}>
            <h4 className="text-xs font-bold text-[#100D24]">{card.title}</h4>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{card.body}</p>
          </article>
        ))}
      </div>

      {/* Risks vs Optimization Recommendations */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
          <h4 className="text-xs font-bold text-rose-900">Campaign Risks</h4>
          <ul className="mt-2.5 space-y-2 text-sm text-slate-800">
            {analysis.campaign_risks?.map((risk, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" aria-hidden="true" />
                <span>{risk}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <h4 className="text-xs font-bold text-emerald-900">
            Optimization Recommendations
          </h4>
          <ul className="mt-2.5 space-y-2 text-sm text-slate-800">
            {analysis.optimization_recommendations?.map((rec, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" aria-hidden="true" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {disclaimer && (
        <p className="rounded-xl border border-amber-300 bg-amber-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950">
          <span className="font-semibold">Attribution &amp; Scope:</span> {disclaimer}
        </p>
      )}
    </div>
  )
}
