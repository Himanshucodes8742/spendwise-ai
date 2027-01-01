import { useState } from 'react'
import { ArrowRightIcon, BuilderIcon, SparklesIcon } from './Icons'
import MLPredictionPanel from './MLPredictionPanel'
import { SAMPLE_ACTIVITY_ITEMS, formatINR } from '../utils/storage'

const BENCHMARK_REACH_SERIES = [
  { week: 'Week 1', reach: 38, engagement: 4.2, label: '380K' },
  { week: 'Week 2', reach: 62, engagement: 4.8, label: '620K' },
  { week: 'Week 3', reach: 84, engagement: 5.1, label: '840K' },
  { week: 'Week 4', reach: 71, engagement: 4.6, label: '710K' },
]

const TIER_BENCHMARKS = [
  { tier: 'Nano (1K–10K)', share: 20, estEr: '6.4% ER', color: 'bg-indigo-600' },
  { tier: 'Micro (10K–100K)', share: 45, estEr: '4.9% ER', color: 'bg-violet-600' },
  { tier: 'Mid-tier (100K–500K)', share: 25, estEr: '3.4% ER', color: 'bg-sky-500' },
  { tier: 'Macro (500K+)', share: 10, estEr: '2.2% ER', color: 'bg-slate-400' },
]

export default function DashboardView({
  campaigns,
  activeCampaign,
  loadingCampaigns = false,
  campaignsError = '',
  onRetryLoad,
  onCreateCampaign,
  onViewCampaign,
  onDeleteCampaign,
  deletingCampaignId = null,
  migrationNotice = null,
  onDismissMigrationNotice,
}) {
  const [quickFollowers, setQuickFollowers] = useState(() =>
    activeCampaign?.influencerFollowers !== undefined &&
    activeCampaign?.influencerFollowers !== ''
      ? String(activeCampaign.influencerFollowers)
      : '25000'
  )
  const [quickSponsored, setQuickSponsored] = useState(() =>
    activeCampaign?.sponsored === 0 || activeCampaign?.sponsored === 1
      ? activeCampaign.sponsored
      : 1
  )
  const [quickPrediction, setQuickPrediction] = useState(
    () => activeCampaign?.mlPrediction || null
  )
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const totalSavedBudget = campaigns.reduce(
    (sum, item) => sum + (Number(item.budgetInr) || 0),
    0
  )
  const hasSaved = campaigns.length > 0
  const displayedPrediction = quickPrediction || activeCampaign?.mlPrediction || null

  function handleFollowersChange(value) {
    setQuickFollowers(value)
    setQuickPrediction(null)
  }

  function handleSponsoredChange(value) {
    setQuickSponsored(value)
    setQuickPrediction(null)
  }

  return (
    <div className="space-y-6">
      {/* Migration Status Notice */}
      {migrationNotice && (
        <div
          role="status"
          className={`flex flex-col justify-between gap-3 rounded-2xl border px-5 py-4 text-sm sm:flex-row sm:items-center ${
            migrationNotice.failedItems?.length > 0
              ? 'border-amber-200 bg-amber-50 text-amber-900'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          <div className="space-y-1">
            {migrationNotice.migratedCount > 0 && (
              <p className="font-semibold">
                Migrated {migrationNotice.migratedCount} saved browser campaign
                {migrationNotice.migratedCount > 1 ? 's' : ''} to Neon PostgreSQL.
              </p>
            )}
            {migrationNotice.failedItems?.length > 0 && (
              <p className="text-xs">
                {migrationNotice.failedItems.length} legacy local campaign
                {migrationNotice.failedItems.length > 1 ? 's' : ''} could not be
                migrated automatically:{' '}
                {migrationNotice.failedItems
                  .map((item) => `${item.name} (${item.reason})`)
                  .join('; ')}
              </p>
            )}
          </div>
          {onDismissMigrationNotice && (
            <button
              type="button"
              onClick={onDismissMigrationNotice}
              className="shrink-0 cursor-pointer rounded-lg border border-current/20 bg-white/70 px-3 py-1 text-xs font-semibold transition hover:bg-white"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Backend / Neon Load Error */}
      {campaignsError && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800 sm:flex-row sm:items-center"
        >
          <div>
            <p className="font-semibold">Unable to load campaigns from Neon PostgreSQL</p>
            <p className="mt-0.5 text-xs text-rose-700">{campaignsError}</p>
          </div>
          {onRetryLoad && (
            <button
              type="button"
              onClick={onRetryLoad}
              className="shrink-0 cursor-pointer rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              Retry Connection
            </button>
          )}
        </div>
      )}

      {/* Welcome Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8">
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-gradient-to-br from-indigo-100/70 via-violet-100/40 to-transparent blur-2xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <SparklesIcon className="h-3.5 w-3.5" />
              <span>Campaign Strategy Workspace · Neon + ML + AI Council</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Autonomous Influencer Campaign Planning
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              Manage campaign briefs persisted in Neon PostgreSQL, inspect INR
              budgets, and run live ML engagement predictions (expected post likes
              and comments) via the FastAPI inference service.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {activeCampaign && (
              <button
                type="button"
                onClick={() => onViewCampaign(activeCampaign.id)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
              >
                View Latest Summary
              </button>
            )}
            <button
              type="button"
              onClick={onCreateCampaign}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-600"
            >
              <BuilderIcon className="h-4 w-4" />
              <span>Create New Campaign</span>
            </button>
          </div>
        </div>
      </section>

      {/* Campaign Overview KPI Cards (Actual vs ML vs Sample clearly distinguished) */}
      <section aria-label="Campaign Overview Metrics">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* Actual Campaign Budget */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs transition hover:border-slate-300">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Total Campaign Budget
              </span>
              <span
                className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  hasSaved
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {loadingCampaigns ? 'Loading...' : hasSaved ? 'Neon DB' : 'Empty'}
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              {loadingCampaigns ? '—' : formatINR(totalSavedBudget)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {loadingCampaigns
                ? 'Syncing campaigns from Neon PostgreSQL...'
                : hasSaved
                  ? `Across ${campaigns.length} persisted campaign${campaigns.length > 1 ? 's' : ''}`
                  : 'No persisted campaigns yet'}
            </p>
          </div>

          {/* Active Campaign Brief */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs transition hover:border-slate-300">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Active Campaign Brief
              </span>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                {activeCampaign ? activeCampaign.objective : 'Not Set'}
              </span>
            </div>
            <p className="mt-3 truncate text-lg font-bold tracking-tight text-slate-900">
              {loadingCampaigns
                ? 'Loading...'
                : activeCampaign
                  ? activeCampaign.name
                  : 'No Campaign Created'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {activeCampaign
                ? `${activeCampaign.creatorType} creators · ${activeCampaign.duration}`
                : 'Use Campaign Builder to configure a brief'}
            </p>
          </div>

          {/* ML-Predicted Likes */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs transition hover:border-slate-300">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Predicted Likes
              </span>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                ML Estimate
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              {displayedPrediction
                ? displayedPrediction.predicted_likes.toLocaleString('en-IN')
                : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {displayedPrediction
                ? `${displayedPrediction.inputs.user_followers.toLocaleString('en-IN')} followers · ${
                    displayedPrediction.inputs.sponsored === 1 ? 'Sponsored' : 'Unsponsored'
                  }`
                : 'Run ML Engagement Predictor below'}
            </p>
          </div>

          {/* ML-Predicted Comments */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs transition hover:border-slate-300">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Predicted Comments
              </span>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                ML Estimate
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              {displayedPrediction
                ? displayedPrediction.predicted_comments.toLocaleString('en-IN')
                : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {displayedPrediction
                ? 'Live prediction from FastAPI ML endpoint'
                : 'Likes & comments only (not reach/ROI)'}
            </p>
          </div>
        </div>
      </section>

      {/* Live ML Engagement Predictor */}
      <section aria-label="Live ML Engagement Predictor">
        <MLPredictionPanel
          followers={quickFollowers}
          sponsored={quickSponsored}
          onFollowersChange={handleFollowersChange}
          onSponsoredChange={handleSponsoredChange}
          prediction={quickPrediction}
          onPredictionResult={setQuickPrediction}
          title="Quick ML Engagement Estimator"
          subtitle="Test expected post likes and comments for any follower count and sponsorship status."
        />
      </section>

      {/* Sample Reference Charts (Explicitly Non-ML Sample Benchmarks) */}
      <section className="grid gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Illustrative Pacing Benchmark
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Sample 4-week campaign pacing reference (non-ML static demo data; ML
                models do not predict reach)
              </p>
            </div>
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800">
              Sample Reference
            </span>
          </div>

          <div className="mt-6 grid grid-cols-4 items-end gap-4 pt-4">
            {BENCHMARK_REACH_SERIES.map((point) => (
              <div key={point.week} className="flex flex-col items-center">
                <span className="mb-2 text-xs font-semibold text-slate-700 tabular-nums">
                  {point.label}
                </span>
                <div className="flex h-36 w-full max-w-[56px] items-end rounded-xl bg-slate-100 p-1.5">
                  <div
                    className="w-full rounded-lg bg-gradient-to-t from-indigo-600 to-violet-500 transition-all"
                    style={{ height: `${point.reach}%` }}
                  />
                </div>
                <span className="mt-2.5 text-xs font-medium text-slate-700">
                  {point.week}
                </span>
                <span className="text-[11px] text-slate-500 tabular-nums">
                  {point.engagement}% ER
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Engagement by Creator Tier
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Static reference rates across Indian creator tiers
              </p>
            </div>
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800">
              Sample Reference
            </span>
          </div>

          <div className="mt-6 space-y-4">
            {TIER_BENCHMARKS.map((item) => (
              <div key={item.tier} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{item.tier}</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {item.estEr}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${item.color}`}
                    style={{ width: `${item.share + 25}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Campaign Activity */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Recent Campaign Activity
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Persisted Neon PostgreSQL campaigns appear first, followed by sample demo briefs.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateCampaign}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <span>New Campaign</span>
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-4 divide-y divide-slate-100">
          {loadingCampaigns && (
            <div className="py-6 text-center text-sm text-slate-500">
              Loading campaigns from Neon PostgreSQL...
            </div>
          )}

          {!loadingCampaigns && !hasSaved && !campaignsError && (
            <div className="py-5 text-sm text-slate-500">
              No campaigns saved in Neon PostgreSQL yet. Click{' '}
              <span className="font-semibold text-slate-700">New Campaign</span> to
              create your first persisted brief.
            </div>
          )}

          {campaigns.map((campaign) => {
            const isConfirming = confirmDeleteId === campaign.id
            const isDeleting = deletingCampaignId === campaign.id

            return (
              <div
                key={campaign.id}
                className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold text-slate-900">
                      {campaign.name}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                      Saved in Neon
                    </span>
                    {campaign.mlPrediction && (
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                        ML: {campaign.mlPrediction.predicted_likes} likes ·{' '}
                        {campaign.mlPrediction.predicted_comments} comments
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {campaign.category} · {campaign.objective} · {campaign.creatorType}{' '}
                    creators · {campaign.duration}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="mr-1 text-sm font-semibold text-slate-900 tabular-nums">
                    {formatINR(campaign.budgetInr)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onViewCampaign(campaign.id)}
                    className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600"
                  >
                    Open Summary
                  </button>

                  {onDeleteCampaign &&
                    (isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={async () => {
                            await onDeleteCampaign(campaign.id)
                            setConfirmDeleteId(null)
                          }}
                          className="cursor-pointer rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
                        >
                          {isDeleting ? 'Deleting...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(null)}
                          className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(campaign.id)}
                        className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:border-rose-200 hover:bg-rose-50"
                      >
                        Delete
                      </button>
                    ))}
                </div>
              </div>
            )
          })}

          {SAMPLE_ACTIVITY_ITEMS.map((sample) => (
            <div
              key={sample.id}
              className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-medium text-slate-700">
                    {sample.title}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {sample.status}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {sample.category} · {sample.objective} · {sample.creatorType} creators
                </p>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-slate-700 tabular-nums">
                  {formatINR(sample.budgetInr)}
                </span>
                <span className="text-xs text-slate-400">{sample.timestampLabel}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
