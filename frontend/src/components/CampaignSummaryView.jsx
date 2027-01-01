import { useEffect, useState } from 'react'
import { formatAIProviderLabel } from '../utils/api'
import { formatINR } from '../utils/storage'
import { MLContextBanner, StrategicIntelligenceGrid } from './AIAnalysisCards'
import AnimatedNumber from './AnimatedNumber'
import { ArrowRightIcon, CheckCircleIcon, SparklesIcon } from './Icons'
import IntelligenceNetworkPanel from './IntelligenceNetworkPanel'
import { SummarySkeleton } from './Skeletons'

export default function CampaignSummaryView({
  campaign,
  loading = false,
  loadError = '',
  onRetryLoad,
  onEditCampaign,
  onCreateNew,
  onBackToDashboard,
  onRunAndSavePrediction,
  onAnalyzeCampaign,
  aiAnalysisLoading,
  aiAnalysisError,
  onOpenDecisionCouncil,
  onDeleteCampaign,
  deleting = false,
  backendStatus = 'idle',
  intelligenceOverview = null,
}) {
  const [mlLoading, setMlLoading] = useState(false)
  const [mlError, setMlError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    setMlError('')
    setMlLoading(false)
    setConfirmDelete(false)
  }, [campaign?.id])

  if (loading && !campaign) {
    return <SummarySkeleton />
  }

  if (loadError && !campaign) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <h1 className="text-lg font-bold text-rose-900">Unable to load campaign</h1>
        <p className="mt-2 text-sm text-rose-700">{loadError}</p>
        <div className="mt-6 flex justify-center gap-3">
          {onRetryLoad && (
            <button
              type="button"
              onClick={onRetryLoad}
              className="min-h-[40px] cursor-pointer rounded-lg bg-rose-700 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-600"
            >
              Retry
            </button>
          )}
          <button
            type="button"
            onClick={onBackToDashboard}
            className="min-h-[40px] cursor-pointer rounded-lg border border-rose-200 bg-white px-5 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-100"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    )
  }

  if (!campaign) {
    return (
      <div className="sw-panel mx-auto max-w-2xl p-8 text-center">
        <h1 className="text-xl font-bold text-slate-900">No Active Campaign Selected</h1>
        <p className="mt-2 text-sm text-slate-500">
          Create a campaign brief in Campaign Builder or select one from Dashboard to view its persisted summary.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={onCreateNew}
            className="min-h-[40px] cursor-pointer rounded-lg bg-[#100D24] px-5 py-2 text-sm font-semibold text-white hover:bg-violet-700"
          >
            Open Campaign Builder
          </button>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="min-h-[40px] cursor-pointer rounded-lg border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    )
  }

  const budget = Number(campaign.budgetInr) || 0
  const creatorFeeShare = Math.round(budget * 0.75)
  const productionShare = Math.round(budget * 0.15)
  const bufferShare = budget - creatorFeeShare - productionShare

  const followers =
    campaign.influencerFollowers !== undefined && campaign.influencerFollowers !== ''
      ? Number(campaign.influencerFollowers)
      : 25000
  const sponsoredFlag =
    campaign.sponsored === 0 || campaign.sponsored === 1 ? campaign.sponsored : 1
  const mlPrediction = campaign.mlPrediction || null
  const mlHistory = campaign.mlPredictionsHistory || []
  const aiHistory = campaign.aiAnalysesHistory || []

  async function handleRunMlPrediction() {
    setMlLoading(true)
    setMlError('')
    try {
      await onRunAndSavePrediction?.(campaign.id, followers, sponsoredFlag)
    } catch (err) {
      setMlError(
        err instanceof Error ? err.message : 'Failed to fetch ML prediction.'
      )
    } finally {
      setMlLoading(false)
    }
  }

  return (
    <div className="sw-enter mx-auto max-w-6xl space-y-6">
      {loadError && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {loadError}
        </div>
      )}

      {/* Dark Chromatic Brief Hero */}
      <section className="sw-dark-hero p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-300">
              <CheckCircleIcon className="h-3.5 w-3.5" />
              <span>Persisted in Neon PostgreSQL</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-white">
              {campaign.name}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              {campaign.category} · {campaign.objective} · Updated{' '}
              {new Intl.DateTimeFormat('en-IN', {
                dateStyle: 'medium',
                timeStyle: 'short',
              }).format(new Date(campaign.updatedAt))}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onEditCampaign}
              className="min-h-[40px] cursor-pointer rounded-lg border border-[#2E2554] bg-[#1D1738] px-4 py-2 text-sm font-semibold text-slate-100 hover:border-violet-400/60"
            >
              Edit Brief
            </button>
            <button
              type="button"
              onClick={onCreateNew}
              className="min-h-[40px] cursor-pointer rounded-lg border border-[#2E2554] bg-[#100D24] px-4 py-2 text-sm font-semibold text-slate-200 hover:border-slate-500"
            >
              New Campaign
            </button>

            {onDeleteCampaign &&
              (confirmDelete ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => onDeleteCampaign(campaign.id)}
                    className="min-h-[40px] cursor-pointer rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
                  >
                    {deleting ? 'Deleting…' : 'Confirm Delete'}
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[40px] cursor-pointer rounded-lg border border-[#2E2554] bg-[#1D1738] px-3 py-2 text-sm font-medium text-slate-200"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[40px] cursor-pointer rounded-lg border border-rose-400/40 bg-rose-500/10 px-3.5 py-2 text-sm font-semibold text-rose-200 hover:bg-rose-500/20"
                >
                  Delete
                </button>
              ))}

            <button
              type="button"
              onClick={() => onAnalyzeCampaign?.(campaign)}
              disabled={aiAnalysisLoading}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-950/50 transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <SparklesIcon className="h-4 w-4" />
              <span>
                {aiAnalysisLoading
                  ? 'Convening Intelligence…'
                  : campaign.aiAnalysis
                    ? 'Re-analyse Campaign'
                    : 'Analyse Campaign'}
              </span>
            </button>
          </div>
        </div>

        {aiAnalysisError && (
          <div role="alert" className="mt-4 rounded-lg border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-100">
            {aiAnalysisError}
          </div>
        )}
      </section>

      {/* Saved AI Intelligence Block */}
      {campaign.aiAnalysis && (
        <section className="sw-panel space-y-5 border-t-4 border-t-violet-600 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#100D24]">
                Persisted Campaign Intelligence Report
              </h2>
              <p className="text-xs text-slate-500">
                {formatAIProviderLabel(campaign.aiAnalysis.provider_used)} (
                {campaign.aiAnalysis.model_used})
                {campaign.aiAnalysis.fallback_used ? ' · Fallback Active' : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenDecisionCouncil}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#100D24] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
            >
              <span>Open AI Decision Council</span>
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </button>
          </div>

          <MLContextBanner mlContext={campaign.aiAnalysis.ml_context} />

          {(campaign.aiAnalysis.content_intelligence ||
            campaign.aiAnalysis.portfolio_summary?.primary_portfolio) && (
            <div className="grid gap-3 sm:grid-cols-2">
              {campaign.aiAnalysis.content_intelligence && (
                <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-4 text-xs">
                  <span className="font-semibold text-violet-900">
                    InfluEmo Content Resonance
                  </span>
                  <p className="mt-1 font-mono text-sm font-bold text-violet-800">
                    {campaign.aiAnalysis.content_intelligence.resonance_score} / 100 (
                    {campaign.aiAnalysis.content_intelligence.matched_influemo_domain})
                  </p>
                </div>
              )}
              {campaign.aiAnalysis.portfolio_summary?.primary_portfolio && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
                  <span className="font-semibold text-emerald-900">
                    Attached Portfolio Optimization
                  </span>
                  <p className="mt-1 font-mono text-sm font-bold text-emerald-800">
                    {campaign.aiAnalysis.portfolio_summary.primary_portfolio.selected_count} creators ·{' '}
                    {formatINR(
                      campaign.aiAnalysis.portfolio_summary.primary_portfolio.total_spend_inr
                    )}
                  </p>
                </div>
              )}
            </div>
          )}

          <StrategicIntelligenceGrid aiAnalysis={campaign.aiAnalysis} />
        </section>
      )}

      {/* Expandable Intelligence Network */}
      <IntelligenceNetworkPanel
        activeCampaign={campaign}
        backendStatus={backendStatus}
        intelligenceOverview={intelligenceOverview}
        contextLabel={campaign.name}
      />

      {/* ML Engagement Prediction Card */}
      <section className="sw-panel border-l-4 border-l-cyan-500 p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-violet-100 pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-[#100D24]">
                ML-Predicted Post Engagement
              </h2>
              <span className="rounded bg-cyan-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-800">
                Zenodo V2 ML
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Persisted inference for{' '}
              <span className="font-mono font-semibold text-slate-800">
                {followers.toLocaleString('en-IN')} followers
              </span>{' '}
              · {sponsoredFlag === 1 ? 'Sponsored (1)' : 'Unsponsored (0)'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleRunMlPrediction}
            disabled={mlLoading}
            className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-cyan-700 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            <SparklesIcon className="h-4 w-4" />
            <span>
              {mlLoading
                ? 'Predicting…'
                : mlPrediction
                  ? 'Refresh ML Prediction'
                  : 'Predict Likes & Comments'}
            </span>
          </button>
        </div>

        {mlError && (
          <div role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
            {mlError}
          </div>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-2" aria-live="polite">
          <div className="rounded-xl border border-cyan-200 bg-gradient-to-br from-white to-cyan-50/70 p-4">
            <span className="text-xs font-semibold text-cyan-900">Predicted Likes</span>
            <p className="mt-2 font-mono text-2xl font-bold text-[#100D24] tabular-nums">
              {mlPrediction ? <AnimatedNumber value={mlPrediction.predicted_likes} /> : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {mlPrediction
                ? 'Saved to Neon ml_predictions'
                : 'Click Predict Likes & Comments to run and save live ML inference'}
            </p>
          </div>

          <div className="rounded-xl border border-violet-200 bg-gradient-to-br from-white to-violet-50/70 p-4">
            <span className="text-xs font-semibold text-violet-900">Predicted Comments</span>
            <p className="mt-2 font-mono text-2xl font-bold text-[#100D24] tabular-nums">
              {mlPrediction ? <AnimatedNumber value={mlPrediction.predicted_comments} /> : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {mlPrediction
                ? `Saved ${new Intl.DateTimeFormat('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  }).format(new Date(mlPrediction.fetchedAt))}`
                : 'Does not predict views, reach, conversions, or ROI'}
            </p>
          </div>
        </div>
      </section>

      {/* Brief + Dark Budget Ledger */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="sw-panel space-y-5 p-6 lg:col-span-7">
          <h2 className="border-b border-violet-100 pb-3 text-base font-semibold text-[#100D24]">
            Submitted Campaign Brief
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sw-panel-muted p-3.5">
              <span className="text-[11px] font-medium text-slate-500">Objective</span>
              <p className="mt-1 text-sm font-semibold text-slate-900">{campaign.objective}</p>
            </div>
            <div className="sw-panel-muted p-3.5">
              <span className="text-[11px] font-medium text-slate-500">Duration</span>
              <p className="mt-1 text-sm font-semibold text-slate-900">{campaign.duration}</p>
            </div>
            <div className="sw-panel-muted p-3.5">
              <span className="text-[11px] font-medium text-slate-500">Preferred Tier</span>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {campaign.creatorType} ({followers.toLocaleString('en-IN')} followers)
              </p>
            </div>
            <div className="sw-panel-muted p-3.5">
              <span className="text-[11px] font-medium text-slate-500">Sponsorship &amp; Risk</span>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {sponsoredFlag === 1 ? 'Sponsored (1)' : 'Unsponsored (0)'} · {campaign.riskPreference}
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-600">Product Description</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-800">{campaign.description}</p>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-600">Target Audience</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-800">{campaign.targetAudience}</p>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-600">Additional Instructions</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {campaign.instructions || 'No additional instructions provided.'}
            </p>
          </div>
        </section>

        <section className="sw-dark-card flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between border-b border-[#2E2554] pb-3">
              <h2 className="text-base font-semibold text-white">Budget Ledger</h2>
              <span className="rounded border border-[#2E2554] bg-[#100D24] px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                INR
              </span>
            </div>

            <div className="mt-5 rounded-xl border border-[#2E2554] bg-[#100D24] p-5">
              <span className="text-xs font-medium text-slate-400">Committed Budget</span>
              <p className="mt-1 font-mono text-3xl font-bold tracking-tight text-emerald-300 tabular-nums">
                <AnimatedNumber value={budget} formatter={(v) => formatINR(Math.round(v))} />
              </p>
              <p className="mt-1.5 text-xs text-slate-400">
                {campaign.duration} · {campaign.riskPreference} Risk
              </p>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-300">
                  Pre-Optimization Guideline Split
                </h3>
                <span className="font-mono text-[10px] text-slate-400">75 / 15 / 10</span>
              </div>

              <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-[#100D24]" aria-hidden="true">
                <div className="bg-emerald-400" style={{ width: '75%' }} />
                <div className="bg-violet-400" style={{ width: '15%' }} />
                <div className="bg-cyan-400" style={{ width: '10%' }} />
              </div>

              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" aria-hidden="true" />
                    Creator Payouts (75%)
                  </span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {formatINR(creatorFeeShare)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-violet-400" aria-hidden="true" />
                    Seeding &amp; Content (15%)
                  </span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {formatINR(productionShare)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" aria-hidden="true" />
                    Performance Buffer (10%)
                  </span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {formatINR(bufferShare)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <p className="mt-6 rounded-xl border border-[#2E2554] bg-[#100D24]/80 p-3 text-xs leading-relaxed text-slate-300">
            Static 75/15/10 planning guide. Use <strong>Portfolio Simulator</strong> for exact Branch-and-Bound creator-level allocation.
          </p>
        </section>
      </div>

      {/* Persisted Run History */}
      {(mlHistory.length > 0 || aiHistory.length > 0) && (
        <section className="sw-panel p-6">
          <h2 className="border-b border-violet-100 pb-3 text-base font-semibold text-[#100D24]">
            Persisted Neon Run History
          </h2>
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold text-cyan-800">
                ML Predictions ({mlHistory.length})
              </h3>
              {mlHistory.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No ML runs saved yet.</p>
              ) : (
                <ul className="mt-2.5 space-y-2">
                  {mlHistory.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between rounded-lg border border-violet-100 bg-[#F7F5FC] px-3.5 py-2.5 text-xs"
                    >
                      <span className="text-slate-700">
                        <span className="font-mono font-semibold">{item.predicted_likes}</span> likes ·{' '}
                        <span className="font-mono font-semibold">{item.predicted_comments}</span> comments{' '}
                        ({item.follower_count.toLocaleString('en-IN')} ·{' '}
                        {item.sponsored === 1 ? 'Sponsored' : 'Unsponsored'})
                      </span>
                      <span className="font-mono text-slate-500">
                        {new Intl.DateTimeFormat('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        }).format(new Date(item.created_at))}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold text-violet-800">
                Saved AI Analyses ({aiHistory.length})
              </h3>
              {aiHistory.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No AI analysis runs saved yet.</p>
              ) : (
                <ul className="mt-2.5 space-y-2">
                  {aiHistory.map((item) => {
                    const attr = item.analysis_json?.llm_attribution || {}
                    const modelName = attr.model_used || item.gemini_model
                    const providerName =
                      attr.provider_used ||
                      (String(modelName || '').toLowerCase().includes('gemini')
                        ? 'gemini'
                        : 'groq')
                    return (
                      <li
                        key={item.id}
                        className="flex items-center justify-between rounded-lg border border-violet-100 bg-[#F7F5FC] px-3.5 py-2.5 text-xs"
                      >
                        <span className="font-medium text-slate-700">
                          {formatAIProviderLabel(providerName)} · {modelName}
                          {attr.fallback_used ? ' (Fallback)' : ''} ·{' '}
                          {item.decision_council_json?.length || 0} perspectives
                        </span>
                        <span className="font-mono text-slate-500">
                          {new Intl.DateTimeFormat('en-IN', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          }).format(new Date(item.created_at))}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
