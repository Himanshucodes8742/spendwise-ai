import { MLContextBanner, StrategicIntelligenceGrid } from './AIAnalysisCards'
import { ArrowRightIcon, CouncilIcon, SparklesIcon } from './Icons'
import { formatAIProviderLabel } from '../utils/api'
import { formatINR } from '../utils/storage'

export default function AIDecisionCouncilView({
  activeCampaign,
  attachedPortfolio = null,
  loadingCampaign = false,
  loadError = '',
  onRetryLoad,
  loading,
  error,
  onRunCouncil,
  onGoToBuilder,
  onGoToSummary,
  onGoToSimulator,
}) {
  if (loadingCampaign && !activeCampaign?.aiAnalysis) {
    return (
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-2xs">
        <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
        <p className="mt-3 text-sm text-slate-600">
          Loading saved campaign and AI Decision Council from Neon...
        </p>
      </div>
    )
  }

  if (loadError && !activeCampaign) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <h1 className="text-lg font-bold text-rose-900">
          Could not load AI Decision Council
        </h1>
        <p className="mt-2 text-sm text-rose-700">{loadError}</p>
        <div className="mt-5 flex justify-center gap-3">
          {onRetryLoad && (
            <button
              type="button"
              onClick={onRetryLoad}
              className="cursor-pointer rounded-xl bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600"
            >
              Retry
            </button>
          )}
          <button
            type="button"
            onClick={onGoToBuilder}
            className="cursor-pointer rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-100"
          >
            Open Campaign Builder
          </button>
        </div>
      </div>
    )
  }

  if (!activeCampaign) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-2xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <CouncilIcon className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          AI Decision Council
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Create a campaign brief in the Campaign Builder first so our ML model and
          AI Decision Council can evaluate it together.
        </p>
        <button
          type="button"
          onClick={onGoToBuilder}
          className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600"
        >
          <span>Open Campaign Builder</span>
          <ArrowRightIcon className="h-4 w-4" />
        </button>
      </div>
    )
  }

  const aiAnalysis = activeCampaign.aiAnalysis || null
  const followers =
    activeCampaign.influencerFollowers !== undefined &&
    activeCampaign.influencerFollowers !== ''
      ? Number(activeCampaign.influencerFollowers)
      : 25000
  const sponsored =
    activeCampaign.sponsored === 0 || activeCampaign.sponsored === 1
      ? activeCampaign.sponsored
      : 1

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
              <SparklesIcon className="h-3.5 w-3.5" />
              <span>AI Decision Council · Persisted in Neon</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              AI Decision Council
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Active Brief:{' '}
              <span className="font-semibold text-slate-800">
                {activeCampaign.name}
              </span>{' '}
              · {formatINR(activeCampaign.budgetInr)} · {activeCampaign.objective} ·{' '}
              {activeCampaign.riskPreference} Risk
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onGoToSummary}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              View Summary
            </button>
            <button
              type="button"
              onClick={() => onRunCouncil(activeCampaign)}
              disabled={loading}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-indigo-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  <span>Convening Council...</span>
                </>
              ) : (
                <>
                  <SparklesIcon className="h-4 w-4" />
                  <span>
                    {aiAnalysis
                      ? 'Re-run Decision Council'
                      : 'Convene AI Decision Council'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {error}
          </div>
        )}
      </section>

      {/* ML Context + Verified Evidence Section */}
      <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
        {aiAnalysis?.ml_context ? (
          <MLContextBanner mlContext={aiAnalysis.ml_context} />
        ) : activeCampaign.mlPrediction ? (
          <MLContextBanner
            mlContext={{
              user_followers: activeCampaign.mlPrediction.inputs.user_followers,
              sponsored: activeCampaign.mlPrediction.inputs.sponsored,
              predicted_likes: activeCampaign.mlPrediction.predicted_likes,
              predicted_comments: activeCampaign.mlPrediction.predicted_comments,
              source: 'SpendWise ML Model (likes & comments only)',
            }}
          />
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
            ML engagement predictions for{' '}
            <span className="font-semibold text-slate-800">
              {followers.toLocaleString('en-IN')} followers (
              {sponsored === 1 ? 'Sponsored' : 'Unsponsored'})
            </span>{' '}
            will be computed and persisted in Neon automatically when you convene
            the AI Decision Council.
          </div>
        )}

        {/* Deterministic Portfolio & InfluEmo Evidence Strip */}
        {(() => {
          const portfolioEvidence = attachedPortfolio || aiAnalysis?.portfolio_summary
          const contentIntel = aiAnalysis?.content_intelligence
          return (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                <span className="font-semibold tracking-wide text-slate-500 uppercase">
                  InfluEmo Content Resonance
                </span>
                {contentIntel ? (
                  <div className="mt-1.5">
                    <p className="font-bold text-indigo-700">
                      {contentIntel.resonance_score} / 100 · Domain:{' '}
                      {contentIntel.matched_influemo_domain}
                    </p>
                    <p className="mt-1 text-slate-600">
                      Objective Fit: {contentIntel.sub_scores?.objective_alignment}% · Domain
                      Similarity: {contentIntel.sub_scores?.domain_tone_similarity}%
                    </p>
                  </div>
                ) : (
                  <p className="mt-1.5 text-slate-600">
                    Computed automatically when you convene the AI Decision Council.
                  </p>
                )}
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                <div>
                  <span className="font-semibold tracking-wide text-slate-500 uppercase">
                    Deterministic Portfolio Split
                  </span>
                  {portfolioEvidence?.primary_portfolio ? (
                    <div className="mt-1.5">
                      <p className="font-bold text-emerald-700">
                        {portfolioEvidence.primary_portfolio.selected_count} creators ·{' '}
                        {formatINR(portfolioEvidence.primary_portfolio.total_spend_inr)} spent ·{' '}
                        {portfolioEvidence.primary_portfolio.aggregated_predicted_likes} likes
                        {portfolioEvidence.is_synthetic_demo ? ' (Synthetic Demo)' : ''}
                      </p>
                      <p className="mt-1 text-slate-600">
                        Attached as verified evidence for the Council; the LLM explains but
                        never invents these numbers.
                      </p>
                    </div>
                  ) : (
                    <p className="mt-1.5 text-slate-600">
                      No candidate portfolio attached yet.
                    </p>
                  )}
                </div>
                {onGoToSimulator && (
                  <button
                    type="button"
                    onClick={onGoToSimulator}
                    className="mt-2 self-start cursor-pointer font-semibold text-indigo-600 hover:underline"
                  >
                    {portfolioEvidence?.primary_portfolio
                      ? 'Adjust Portfolio in Simulator →'
                      : 'Build Creator Portfolio in Simulator →'}
                  </button>
                )}
              </div>
            </div>
          )
        })()}
      </section>

      {/* Council Opinions */}
      {aiAnalysis ? (
        <>
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Council Member Perspectives
              </h2>
              <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
                Saved Analysis · {formatAIProviderLabel(aiAnalysis.provider_used)} (
                {aiAnalysis.model_used})
                {aiAnalysis.fallback_used ? ' · Fallback' : ''}
                {aiAnalysis.generatedAt
                  ? ` · ${new Date(aiAnalysis.generatedAt).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}`
                  : ''}
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {aiAnalysis.decision_council?.map((member) => (
                <div
                  key={member.role}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">
                        {member.role}
                      </h3>
                      <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                        {member.stance}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">
                      {member.rationale}
                    </p>
                  </div>

                  <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <span className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                      Recommended Action
                    </span>
                    <p className="mt-1 text-xs font-medium text-slate-800">
                      {member.action_item}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-6">
            <StrategicIntelligenceGrid aiAnalysis={aiAnalysis} />
          </section>
        </>
      ) : (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">
            Click <span className="font-semibold">Convene AI Decision Council</span>{' '}
            above to run the ML engagement model, generate multi-perspective AI
            recommendations, and persist both to Neon PostgreSQL.
          </p>
        </section>
      )}
    </div>
  )
}
