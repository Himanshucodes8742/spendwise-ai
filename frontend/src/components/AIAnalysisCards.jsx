import { formatAIProviderLabel } from '../utils/api'
import { SparklesIcon } from './Icons'

export function MLContextBanner({ mlContext }) {
  if (!mlContext) return null

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
          ML-Generated Engagement Estimates
        </span>
        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
          {mlContext.source}
        </span>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <div>
          <span className="text-[11px] text-slate-500">Creator Inputs</span>
          <p className="text-sm font-semibold text-slate-900">
            {Number(mlContext.user_followers).toLocaleString('en-IN')} followers ·{' '}
            {mlContext.sponsored === 1 ? 'Sponsored (1)' : 'Unsponsored (0)'}
          </p>
        </div>
        <div>
          <span className="text-[11px] text-slate-500">ML-Predicted Likes</span>
          <p className="text-lg font-bold text-slate-900 tabular-nums">
            {Number(mlContext.predicted_likes).toLocaleString('en-IN')}
          </p>
        </div>
        <div>
          <span className="text-[11px] text-slate-500">ML-Predicted Comments</span>
          <p className="text-lg font-bold text-slate-900 tabular-nums">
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

  const narrativeCards = [
    { title: 'Campaign Strategy', body: analysis.campaign_strategy },
    { title: 'Influencer Suitability', body: analysis.influencer_suitability },
    { title: 'Audience Targeting', body: analysis.audience_targeting },
    { title: 'Budget Allocation Suggestions', body: analysis.budget_allocation_suggestions },
    { title: 'Engagement Expectations', body: analysis.engagement_expectations },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SparklesIcon className="h-4 w-4 text-indigo-600" />
          <h3 className="text-sm font-semibold text-slate-900">
            AI-Generated Strategic Recommendations
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {fallbackUsed && (
            <span
              title={fallbackReason ? `Fallback trigger: ${fallbackReason}` : undefined}
              className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800"
            >
              Fallback Active
            </span>
          )}
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
              providerUsed === 'groq'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-violet-200 bg-violet-50 text-violet-700'
            }`}
          >
            {providerLabel} · {modelUsed}
          </span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {narrativeCards.map((card, index) => (
          <div
            key={card.title}
            className={`rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs ${
              index === 0 ? 'md:col-span-2' : ''
            }`}
          >
            <h4 className="text-xs font-semibold tracking-wide text-indigo-700 uppercase">
              {card.title}
            </h4>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">{card.body}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-rose-200/70 bg-rose-50/40 p-4">
          <h4 className="text-xs font-semibold tracking-wide text-rose-800 uppercase">
            Campaign Risks
          </h4>
          <ul className="mt-2.5 space-y-2 text-sm text-slate-700">
            {analysis.campaign_risks?.map((risk, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                <span>{risk}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-4">
          <h4 className="text-xs font-semibold tracking-wide text-emerald-800 uppercase">
            Optimization Recommendations
          </h4>
          <ul className="mt-2.5 space-y-2 text-sm text-slate-700">
            {analysis.optimization_recommendations?.map((rec, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {disclaimer && (
        <p className="rounded-xl border border-amber-200/70 bg-amber-50/60 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
          <span className="font-semibold">Attribution &amp; Scope:</span> {disclaimer}
        </p>
      )}
    </div>
  )
}
