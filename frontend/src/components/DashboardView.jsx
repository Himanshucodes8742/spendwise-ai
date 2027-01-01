import { useEffect, useState } from 'react'
import { formatINR, SAMPLE_ACTIVITY_ITEMS } from '../utils/storage'
import AnimatedNumber from './AnimatedNumber'
import {
  ArrowRightIcon,
  BuilderIcon,
  ChevronDownIcon,
  CreatorsIcon,
  SimulatorIcon,
  StudioIcon,
} from './Icons'
import IntelligenceNetworkPanel from './IntelligenceNetworkPanel'
import MLPredictionPanel from './MLPredictionPanel'
import { DashboardSkeleton } from './Skeletons'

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
  backendStatus = 'idle',
  intelligenceOverview = null,
  onNavigateTab,
}) {
  const [quickFollowers, setQuickFollowers] = useState('25000')
  const [quickSponsored, setQuickSponsored] = useState(1)
  const [quickPrediction, setQuickPrediction] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [showTemplates, setShowTemplates] = useState(false)

  useEffect(() => {
    if (!activeCampaign) return
    setQuickFollowers(
      activeCampaign.influencerFollowers !== undefined &&
        activeCampaign.influencerFollowers !== ''
        ? String(activeCampaign.influencerFollowers)
        : '25000'
    )
    setQuickSponsored(
      activeCampaign.sponsored === 0 || activeCampaign.sponsored === 1
        ? activeCampaign.sponsored
        : 1
    )
    setQuickPrediction(activeCampaign.mlPrediction || null)
  }, [activeCampaign?.id])

  if (loadingCampaigns && campaigns.length === 0) {
    return <DashboardSkeleton />
  }

  const totalSavedBudget = campaigns.reduce(
    (sum, item) => sum + (Number(item.budgetInr) || 0),
    0
  )
  const hasSaved = campaigns.length > 0
  const displayedPrediction = quickPrediction || activeCampaign?.mlPrediction || null

  return (
    <div className="sw-enter space-y-6">
      {/* Migration Notice */}
      {migrationNotice && (
        <div
          role="status"
          className={`flex flex-col justify-between gap-3 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center ${
            migrationNotice.failedItems?.length > 0
              ? 'border-amber-300 bg-amber-50 text-amber-950'
              : 'border-emerald-300 bg-emerald-50 text-emerald-950'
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
                {migrationNotice.failedItems.length > 1 ? 's' : ''} could not be migrated automatically:{' '}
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
              className="min-h-[34px] shrink-0 cursor-pointer rounded-lg border border-current/25 bg-white px-3 py-1 text-xs font-semibold"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Backend Load Error */}
      {campaignsError && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 px-5 py-4 text-sm text-rose-900 sm:flex-row sm:items-center"
        >
          <div>
            <p className="font-semibold">Unable to load persisted campaigns from Neon PostgreSQL</p>
            <p className="mt-0.5 text-xs text-rose-700">{campaignsError}</p>
          </div>
          {onRetryLoad && (
            <button
              type="button"
              onClick={onRetryLoad}
              className="min-h-[38px] shrink-0 cursor-pointer rounded-lg border border-rose-300 bg-white px-4 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
            >
              Retry Connection
            </button>
          )}
        </div>
      )}

      {/* Asymmetrical Dramatic Hero + System Pulse Tower (8 / 4 Bento) */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="sw-dark-hero flex flex-col justify-between p-6 sm:p-7 lg:col-span-8">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-gradient-to-r from-violet-500/30 to-cyan-500/25 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-cyan-200 ring-1 ring-violet-400/40">
                CHROMATIC INTELLIGENCE
              </span>
              <span className="font-mono text-[11px] text-slate-300">
                {activeCampaign ? `Active Brief: ${activeCampaign.name}` : 'Neon Ledger Ready'}
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {activeCampaign ? (
                <>
                  Orchestrate{' '}
                  <span className="bg-gradient-to-r from-cyan-300 via-violet-300 to-emerald-300 bg-clip-text text-transparent">
                    {activeCampaign.name}
                  </span>
                </>
              ) : (
                <>
                  Precision Influencer Strategy,{' '}
                  <span className="bg-gradient-to-r from-cyan-300 to-violet-300 bg-clip-text text-transparent">
                    Grounded in Evidence
                  </span>
                </>
              )}
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
              {activeCampaign
                ? `${activeCampaign.category} · ${activeCampaign.objective} · ${formatINR(activeCampaign.budgetInr)} committed budget across ${activeCampaign.duration} (${activeCampaign.riskPreference} posture).`
                : 'Combine Zenodo V2 engagement ML, InfluEmo 8-emotion lexical intelligence, exact Branch-and-Bound allocation, and a three-member AI Decision Council.'}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            {activeCampaign && (
              <button
                type="button"
                onClick={() => onViewCampaign(activeCampaign.id)}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-950/50 transition-opacity hover:opacity-95"
              >
                <span>Open Brief Dossier</span>
                <ArrowRightIcon className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onCreateCampaign}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-sm font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/25"
            >
              <BuilderIcon className="h-4 w-4" />
              <span>New Campaign</span>
            </button>
            {onNavigateTab && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigateTab('whatif')}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#2E2554] bg-[#100D24]/90 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:border-cyan-400/50"
                >
                  <StudioIcon className="h-3.5 w-3.5" />
                  <span>What-if Studio</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('creators')}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#2E2554] bg-[#100D24]/90 px-3.5 py-2 text-xs font-semibold text-violet-200 hover:border-violet-400/50"
                >
                  <CreatorsIcon className="h-3.5 w-3.5" />
                  <span>Emotion Lab</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('simulator')}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#2E2554] bg-[#100D24]/90 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:border-emerald-400/50"
                >
                  <SimulatorIcon className="h-3.5 w-3.5" />
                  <span>Optimizer</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right Tower: Multi-Engine Telemetry Pulse */}
        <div className="sw-dark-card flex flex-col justify-between p-5 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-[#2E2554] pb-3">
            <span className="font-mono text-[11px] font-semibold text-cyan-300">
              ENGINE TELEMETRY
            </span>
            <span
              className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${
                backendStatus === 'connected'
                  ? 'bg-emerald-400/15 text-emerald-300'
                  : 'bg-amber-400/15 text-amber-200'
              }`}
            >
              {backendStatus === 'connected' ? 'FastAPI Online' : 'Standby'}
            </span>
          </div>

          <ul className="my-3 space-y-2.5 text-xs">
            <li className="flex items-center justify-between rounded-lg border border-[#2E2554] bg-[#100D24] px-3 py-2">
              <span className="flex items-center gap-2 text-slate-200">
                <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                Neon PostgreSQL
              </span>
              <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                {campaigns.length} brief{campaigns.length === 1 ? '' : 's'}
              </span>
            </li>
            <li className="flex items-center justify-between rounded-lg border border-[#2E2554] bg-[#100D24] px-3 py-2">
              <span className="flex items-center gap-2 text-slate-200">
                <span className="h-2 w-2 rounded-full bg-cyan-400" aria-hidden="true" />
                Zenodo V2 ML
              </span>
              <span className="font-mono font-semibold text-cyan-300">
                57,840 posts
              </span>
            </li>
            <li className="flex items-center justify-between rounded-lg border border-[#2E2554] bg-[#100D24] px-3 py-2">
              <span className="flex items-center gap-2 text-slate-200">
                <span className="h-2 w-2 rounded-full bg-violet-400" aria-hidden="true" />
                InfluEmo Lexicon
              </span>
              <span className="font-mono font-semibold text-violet-300">
                {intelligenceOverview?.influemo_profiles?.total_tokens_scored
                  ? `${(intelligenceOverview.influemo_profiles.total_tokens_scored / 1e6).toFixed(2)}M tokens`
                  : '1.86M tokens'}
              </span>
            </li>
            <li className="flex items-center justify-between rounded-lg border border-[#2E2554] bg-[#100D24] px-3 py-2">
              <span className="flex items-center gap-2 text-slate-200">
                <span className="h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
                AI Council Router
              </span>
              <span className="font-mono font-semibold text-amber-200">
                Gemini → Groq
              </span>
            </li>
          </ul>

          <p className="text-[11px] text-slate-400">
            Zero fabricated reach, conversions, or ROI. All predictions link to model inputs.
          </p>
        </div>
      </section>

      {/* Varied Chromatic KPI Strip (4 Distinct Visual Treatments) */}
      <section aria-label="Live Workspace Telemetry">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* 1. Dark Emerald Budget Ledger */}
          <div className="sw-dark-card relative overflow-hidden p-5">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 to-cyan-400" aria-hidden="true" />
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">
                Committed Neon Budget
              </span>
              <span className="rounded bg-emerald-400/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                {hasSaved ? 'Neon DB' : 'Empty'}
              </span>
            </div>
            <p className="mt-3 font-mono text-2xl font-bold tracking-tight text-white tabular-nums">
              <AnimatedNumber value={totalSavedBudget} formatter={(v) => formatINR(Math.round(v))} />
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {hasSaved
                ? `${campaigns.length} persisted campaign${campaigns.length > 1 ? 's' : ''}`
                : 'No persisted campaigns yet'}
            </p>
          </div>

          {/* 2. Editorial Violet-Bordered Brief Card */}
          <div className="sw-panel border-l-4 border-l-violet-600 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600">
                Active Campaign Brief
              </span>
              <span className="rounded bg-violet-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-900">
                {activeCampaign ? activeCampaign.objective : 'None'}
              </span>
            </div>
            <p className="mt-3 truncate text-lg font-bold tracking-tight text-[#100D24]">
              {activeCampaign ? activeCampaign.name : 'No Campaign Selected'}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {activeCampaign
                ? `${activeCampaign.creatorType} · ${activeCampaign.duration} · ${activeCampaign.riskPreference}`
                : 'Create a campaign brief to begin'}
            </p>
          </div>

          {/* 3. Cyan-Tinted ML Likes Telemetry */}
          <div className="rounded-2xl border border-cyan-200 bg-gradient-to-br from-white via-white to-cyan-50 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-cyan-900">
                ML Predicted Likes
              </span>
              <span className="rounded bg-cyan-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-900">
                Zenodo V2
              </span>
            </div>
            <p className="mt-3 font-mono text-2xl font-bold tracking-tight text-[#100D24] tabular-nums">
              {displayedPrediction ? (
                <AnimatedNumber value={displayedPrediction.predicted_likes} />
              ) : (
                '—'
              )}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {displayedPrediction
                ? `${displayedPrediction.inputs.user_followers.toLocaleString('en-IN')} followers · ${
                    displayedPrediction.inputs.sponsored === 1 ? 'Sponsored' : 'Organic'
                  }`
                : 'Run ML estimator in workspace'}
            </p>
          </div>

          {/* 4. Violet-Tinted ML Comments Telemetry */}
          <div className="rounded-2xl border border-violet-200 bg-gradient-to-br from-white via-white to-violet-50 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-violet-900">
                ML Predicted Comments
              </span>
              <span className="rounded bg-violet-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-900">
                Zenodo V2
              </span>
            </div>
            <p className="mt-3 font-mono text-2xl font-bold tracking-tight text-[#100D24] tabular-nums">
              {displayedPrediction ? (
                <AnimatedNumber value={displayedPrediction.predicted_comments} />
              ) : (
                '—'
              )}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {displayedPrediction
                ? 'Single-post likes & comments only'
                : 'Does not estimate reach or ROI'}
            </p>
          </div>
        </div>
      </section>

      {/* Expandable Chromatic Intelligence Network */}
      <IntelligenceNetworkPanel
        activeCampaign={activeCampaign}
        backendStatus={backendStatus}
        intelligenceOverview={intelligenceOverview}
        contextLabel="Workspace Trace"
      />

      {/* Asymmetrical Lower Bento: Live Neon Campaign Ledger (7) + Quick ML Estimator (5) */}
      <div className="grid gap-6 xl:grid-cols-12">
        <section className="sw-panel p-6 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-[#100D24]">
                Persisted Neon Campaigns
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Live PostgreSQL records only. Static demo templates are isolated below.
              </p>
            </div>
            <button
              type="button"
              onClick={onCreateCampaign}
              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 text-xs font-semibold text-violet-700 hover:text-violet-900"
            >
              <span>New Campaign</span>
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </button>
          </div>

          {!hasSaved && !campaignsError ? (
            <div className="mt-4 rounded-xl border border-dashed border-violet-300 bg-[#F7F5FC] p-7 text-center">
              <p className="text-sm font-semibold text-[#100D24]">
                No campaigns persisted in Neon PostgreSQL yet.
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Configure a brief in Campaign Builder to unlock ML history, AI Decision Council, and persistent reports.
              </p>
              <button
                type="button"
                onClick={onCreateCampaign}
                className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[#100D24] px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700"
              >
                <BuilderIcon className="h-4 w-4 text-cyan-300" />
                <span>Create First Campaign</span>
              </button>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <caption className="sr-only">Persisted campaigns stored in Neon PostgreSQL</caption>
                <thead className="border-b border-violet-100 text-[11px] font-semibold uppercase text-slate-500">
                  <tr>
                    <th scope="col" className="py-2.5 pr-3">Campaign</th>
                    <th scope="col" className="py-2.5 pr-3">Objective &amp; Tier</th>
                    <th scope="col" className="py-2.5 pr-3">Budget (INR)</th>
                    <th scope="col" className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-violet-50">
                  {campaigns.map((campaign) => {
                    const isConfirming = confirmDeleteId === campaign.id
                    const isDeleting = deletingCampaignId === campaign.id
                    const isCurrent = activeCampaign?.id === campaign.id

                    return (
                      <tr
                        key={campaign.id}
                        className={isCurrent ? 'bg-violet-50/70' : 'hover:bg-[#F7F5FC]'}
                      >
                        <td className="py-3.5 pr-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-[#100D24]">{campaign.name}</span>
                            {isCurrent && (
                              <span className="rounded bg-violet-600 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                                Active
                              </span>
                            )}
                            <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-800">
                              Neon
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500">{campaign.category}</p>
                        </td>
                        <td className="py-3.5 pr-3 text-slate-700">
                          {campaign.objective} · {campaign.creatorType}
                        </td>
                        <td className="py-3.5 pr-3 font-mono text-sm font-semibold text-[#100D24] tabular-nums">
                          {formatINR(campaign.budgetInr)}
                        </td>
                        <td className="py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => onViewCampaign(campaign.id)}
                              className="min-h-[34px] cursor-pointer rounded-lg border border-violet-200 bg-white px-3 py-1.5 text-xs font-semibold text-violet-900 hover:border-violet-500"
                            >
                              Open
                            </button>

                            {onDeleteCampaign &&
                              (isConfirming ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={async () => {
                                      await onDeleteCampaign(campaign.id)
                                      setConfirmDeleteId(null)
                                    }}
                                    className="min-h-[34px] cursor-pointer rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                                  >
                                    {isDeleting ? 'Deleting…' : 'Confirm'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="min-h-[34px] cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600"
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(campaign.id)}
                                  className="min-h-[34px] cursor-pointer rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                                >
                                  Delete
                                </button>
                              ))}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section aria-label="Live ML Engagement Predictor" className="xl:col-span-5">
          <MLPredictionPanel
            compact
            followers={quickFollowers}
            sponsored={quickSponsored}
            onFollowersChange={(v) => {
              setQuickFollowers(v)
              setQuickPrediction(null)
            }}
            onSponsoredChange={(v) => {
              setQuickSponsored(v)
              setQuickPrediction(null)
            }}
            prediction={quickPrediction}
            onPredictionResult={setQuickPrediction}
            title="Quick ML Engagement Estimator"
            subtitle="Live likes & comments via POST /api/ml/predict."
          />
        </section>
      </div>

      {/* Isolated Static Reference Templates */}
      <section className="sw-panel overflow-hidden">
        <button
          type="button"
          aria-expanded={showTemplates}
          onClick={() => setShowTemplates((p) => !p)}
          className="flex w-full cursor-pointer items-center justify-between gap-3 px-6 py-4 text-left hover:bg-[#F7F5FC]"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-amber-300 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-900">
              Static Reference Only
            </span>
            <span className="text-sm font-semibold text-[#100D24]">
              Sample Brief Templates ({SAMPLE_ACTIVITY_ITEMS.length})
            </span>
            <span className="text-xs text-slate-500">
              Illustrative demo templates (not persisted in Neon)
            </span>
          </div>
          <ChevronDownIcon
            className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
              showTemplates ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showTemplates && (
          <div className="divide-y divide-violet-50 border-t border-violet-100 px-6 py-2">
            {SAMPLE_ACTIVITY_ITEMS.map((sample) => (
              <div
                key={sample.id}
                className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-medium text-slate-800">{sample.title}</p>
                  <p className="text-xs text-slate-500">
                    {sample.category} · {sample.objective} · {sample.creatorType}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-semibold text-slate-800 tabular-nums">
                    {formatINR(sample.budgetInr)}
                  </span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {sample.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
