import { useEffect, useState } from 'react'
import { MLContextBanner, StrategicIntelligenceGrid } from './AIAnalysisCards'
import { ArrowRightIcon, CheckCircleIcon, SparklesIcon } from './Icons'
import { formatAIProviderLabel } from '../utils/api'
import { formatINR } from '../utils/storage'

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
    return (
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-2xs">
        <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
        <p className="mt-3 text-sm text-slate-600">
          Loading campaign summary and history from Neon PostgreSQL...
        </p>
      </div>
    )
  }

  if (loadError && !campaign) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <h1 className="text-lg font-bold text-rose-900">
          Unable to load campaign
        </h1>
        <p className="mt-2 text-sm text-rose-700">{loadError}</p>
        <div className="mt-6 flex justify-center gap-3">
          {onRetryLoad && (
            <button
              type="button"
              onClick={onRetryLoad}
              className="cursor-pointer rounded-xl bg-rose-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-600"
            >
              Retry
            </button>
          )}
          <button
            type="button"
            onClick={onBackToDashboard}
            className="cursor-pointer rounded-xl border border-rose-200 bg-white px-5 py-2.5 text-sm font-semibold text-rose-800 transition hover:bg-rose-100"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    )
  }

  if (!campaign) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-2xs">
        <h1 className="text-xl font-bold text-slate-900">No Active Campaign Yet</h1>
        <p className="mt-2 text-sm text-slate-500">
          Create a campaign brief in the Campaign Builder to inspect its summary
          and budget overview.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={onCreateNew}
            className="cursor-pointer rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600"
          >
            Open Campaign Builder
          </button>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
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
    <div className="mx-auto max-w-5xl space-y-6">
      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {loadError}
        </div>
      )}

      {/* Top Confirmation Header */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <CheckCircleIcon className="h-3.5 w-3.5" />
              <span>Persisted in Neon PostgreSQL</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              {campaign.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {campaign.category} · Updated{' '}
              {new Date(campaign.updatedAt).toLocaleString('en-IN', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onEditCampaign}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Edit Brief
            </button>
            <button
              type="button"
              onClick={onCreateNew}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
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
                    className="cursor-pointer rounded-xl bg-rose-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
                  >
                    {deleting ? 'Deleting...' : 'Confirm Delete'}
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setConfirmDelete(false)}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-rose-600 transition hover:border-rose-200 hover:bg-rose-50"
                >
                  Delete
                </button>
              ))}

            <button
              type="button"
              onClick={() => onAnalyzeCampaign?.(campaign)}
              disabled={aiAnalysisLoading}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-indigo-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {aiAnalysisLoading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  <span>Analysing campaign...</span>
                </>
              ) : (
                <>
                  <SparklesIcon className="h-4 w-4" />
                  <span>
                    {campaign.aiAnalysis
                      ? 'Re-analyse My Campaign'
                      : 'Analyse My Campaign'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {aiAnalysisError && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {aiAnalysisError}
          </div>
        )}

        {/* Live Gemini Campaign Intelligence */}
        {campaign.aiAnalysis && (
          <div className="mt-6 space-y-5 rounded-2xl border border-indigo-200/80 bg-slate-50/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Campaign Intelligence Report
                </h2>
                <p className="text-xs text-slate-500">
                  Persisted in Neon using live ML engagement estimates and{' '}
                  {formatAIProviderLabel(campaign.aiAnalysis.provider_used)} (
                  {campaign.aiAnalysis.model_used})
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenDecisionCouncil}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50"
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
                  <div className="rounded-xl border border-indigo-100 bg-white p-4 text-xs">
                    <span className="font-semibold text-slate-500 uppercase">
                      InfluEmo Content Resonance
                    </span>
                    <p className="mt-1 font-bold text-indigo-700">
                      Score: {campaign.aiAnalysis.content_intelligence.resonance_score} / 100 (
                      {campaign.aiAnalysis.content_intelligence.matched_influemo_domain})
                    </p>
                  </div>
                )}
                {campaign.aiAnalysis.portfolio_summary?.primary_portfolio && (
                  <div className="rounded-xl border border-emerald-100 bg-white p-4 text-xs">
                    <span className="font-semibold text-slate-500 uppercase">
                      Attached Portfolio Optimization
                    </span>
                    <p className="mt-1 font-bold text-emerald-700">
                      {
                        campaign.aiAnalysis.portfolio_summary.primary_portfolio
                          .selected_count
                      }{' '}
                      creators ·{' '}
                      {formatINR(
                        campaign.aiAnalysis.portfolio_summary.primary_portfolio
                          .total_spend_inr
                      )}{' '}
                      spend
                    </p>
                  </div>
                )}
              </div>
            )}
            <StrategicIntelligenceGrid aiAnalysis={campaign.aiAnalysis} />
          </div>
        )}
      </section>

      {/* Live ML Engagement Prediction Card */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                ML-Predicted Post Engagement
              </h2>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                ML-Generated Prediction
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Persisted FastAPI inference for{' '}
              <span className="font-semibold text-slate-700">
                {followers.toLocaleString('en-IN')} followers
              </span>{' '}
              ·{' '}
              <span className="font-semibold text-slate-700">
                {sponsoredFlag === 1 ? 'Sponsored (1)' : 'Unsponsored (0)'}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleRunMlPrediction}
            disabled={mlLoading}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            {mlLoading ? (
              <>
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                <span>Predicting...</span>
              </>
            ) : (
              <>
                <SparklesIcon className="h-4 w-4" />
                <span>
                  {mlPrediction ? 'Refresh ML Prediction' : 'Predict Likes & Comments'}
                </span>
              </>
            )}
          </button>
        </div>

        {mlError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
          >
            {mlError}
          </div>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-4">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Predicted Likes
            </span>
            <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
              {mlPrediction ? mlPrediction.predicted_likes.toLocaleString('en-IN') : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {mlPrediction
                ? 'Saved to Neon ml_predictions'
                : 'Click "Predict Likes & Comments" to run and save live ML model'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-4">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Predicted Comments
            </span>
            <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
              {mlPrediction ? mlPrediction.predicted_comments.toLocaleString('en-IN') : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {mlPrediction
                ? `Saved ${new Date(mlPrediction.fetchedAt).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}`
                : 'Does not predict views, reach, conversions, or ROI'}
            </p>
          </div>
        </div>
      </section>

      {/* Main Summary Grid */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Submitted Campaign Information */}
        <section className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-3">
          <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
            Submitted Campaign Brief
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                Objective
              </span>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {campaign.objective}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-3.5">
              <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                Duration
              </span>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {campaign.duration}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-3.5">
              <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                Preferred Creator Tier
              </span>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {campaign.creatorType} ({followers.toLocaleString('en-IN')} followers)
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-3.5">
              <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                Sponsorship &amp; Risk
              </span>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {sponsoredFlag === 1 ? 'Sponsored (1)' : 'Unsponsored (0)'} ·{' '}
                {campaign.riskPreference}
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Product Description
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {campaign.description}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Target Audience
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {campaign.targetAudience}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Additional Instructions
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {campaign.instructions
                ? campaign.instructions
                : 'No additional instructions provided.'}
            </p>
          </div>
        </section>

        {/* Budget Overview */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-2">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Budget Overview
              </h2>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                INR
              </span>
            </div>

            <div className="mt-5 rounded-xl bg-slate-900 p-5 text-white">
              <span className="text-xs font-medium text-slate-400">
                Total Committed Budget
              </span>
              <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums">
                {formatINR(budget)}
              </p>
              <p className="mt-1.5 text-xs text-slate-400">
                {campaign.duration} · {campaign.riskPreference} Risk
              </p>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Pre-Analysis Planning Split
                </h3>
                <span className="text-[11px] text-slate-400">Guideline</span>
              </div>

              <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="bg-indigo-600" style={{ width: '75%' }} />
                <div className="bg-violet-400" style={{ width: '15%' }} />
                <div className="bg-slate-300" style={{ width: '10%' }} />
              </div>

              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                    Creator Payouts (75%)
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatINR(creatorFeeShare)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-violet-400" />
                    Seeding &amp; Content (15%)
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatINR(productionShare)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    Performance Buffer (10%)
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatINR(bufferShare)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <p className="mt-6 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">
            This structural split is a static 75/15/10 planning guide. Dynamic
            creator-level budget optimization is scheduled for the next phase.
          </p>
        </section>
      </div>

      {/* Persisted History (ML Predictions & Gemini Analyses) */}
      {(mlHistory.length > 0 || aiHistory.length > 0) && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
          <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
            Saved Prediction &amp; Analysis History
          </h2>
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                ML Predictions ({mlHistory.length})
              </h3>
              {mlHistory.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No ML runs saved yet.</p>
              ) : (
                <ul className="mt-2.5 space-y-2">
                  {mlHistory.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
                    >
                      <span className="text-slate-700">
                        <span className="font-semibold">
                          {item.predicted_likes} likes
                        </span>{' '}
                        ·{' '}
                        <span className="font-semibold">
                          {item.predicted_comments} comments
                        </span>{' '}
                        ({item.follower_count.toLocaleString('en-IN')} ·{' '}
                        {item.sponsored === 1 ? 'Sponsored' : 'Unsponsored'})
                      </span>
                      <span className="text-slate-400">
                        {new Date(item.created_at).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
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
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
                      >
                        <span className="font-medium text-slate-700">
                          {formatAIProviderLabel(providerName)} · {modelName}
                          {attr.fallback_used ? ' (Fallback)' : ''} ·{' '}
                          {item.decision_council_json?.length || 0} council perspectives
                        </span>
                        <span className="text-slate-400">
                          {new Date(item.created_at).toLocaleString('en-IN', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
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
