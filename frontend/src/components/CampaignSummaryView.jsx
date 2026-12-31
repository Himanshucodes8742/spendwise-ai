import { useEffect, useState } from 'react'
import { MLContextBanner, StrategicIntelligenceGrid } from './AIAnalysisCards'
import { ArrowRightIcon, CheckCircleIcon, SparklesIcon } from './Icons'
import { predictEngagement } from '../utils/api'
import { formatINR } from '../utils/storage'

export default function CampaignSummaryView({
  campaign,
  onEditCampaign,
  onCreateNew,
  onBackToDashboard,
  onUpdateCampaignPrediction,
  onAnalyzeCampaign,
  aiAnalysisLoading,
  aiAnalysisError,
  onOpenDecisionCouncil,
}) {
  const [mlLoading, setMlLoading] = useState(false)
  const [mlError, setMlError] = useState('')

  useEffect(() => {
    setMlError('')
    setMlLoading(false)
  }, [campaign?.id])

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
  const sponsoredFlag = campaign.sponsored === 0 || campaign.sponsored === 1 ? campaign.sponsored : 1
  const mlPrediction = campaign.mlPrediction || null

  async function handleRunMlPrediction() {
    setMlLoading(true)
    setMlError('')
    try {
      const result = await predictEngagement({
        userFollowers: followers,
        sponsored: sponsoredFlag,
      })
      onUpdateCampaignPrediction?.(campaign.id, result)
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
      {/* Top Confirmation Header */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <CheckCircleIcon className="h-3.5 w-3.5" />
              <span>Actual Saved Brief</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              {campaign.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {campaign.category} · Saved on{' '}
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
            <button
              type="button"
              onClick={() => onAnalyzeCampaign?.(campaign)}
              disabled={aiAnalysisLoading}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-indigo-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {aiAnalysisLoading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  <span>Analysing with Gemini...</span>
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
                  Generated using live ML engagement estimates and Google Gemini AI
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
              Live FastAPI inference for{' '}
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
                ? 'Returned by POST /api/ml/predict'
                : 'Click "Predict Likes & Comments" to run live ML model'}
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
                ? `Updated ${new Date(mlPrediction.fetchedAt).toLocaleTimeString('en-IN', {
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
    </div>
  )
}
