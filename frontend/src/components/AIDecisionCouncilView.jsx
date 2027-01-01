import { useState } from 'react'
import { formatAIProviderLabel } from '../utils/api'
import { formatINR } from '../utils/storage'
import { MLContextBanner, StrategicIntelligenceGrid } from './AIAnalysisCards'
import {
  ArrowRightIcon,
  ChevronDownIcon,
  CouncilIcon,
  ScaleIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TrendingUpIcon,
} from './Icons'
import IntelligenceNetworkPanel from './IntelligenceNetworkPanel'
import { CouncilSkeleton } from './Skeletons'

function getMemberVisualIdentity(role = '', index = 0) {
  const lower = String(role).toLowerCase()
  if (lower.includes('risk') || lower.includes('audit') || lower.includes('guard')) {
    return {
      code: 'SEAT 02 · RISK & GUARDRAILS',
      Icon: ShieldCheckIcon,
      headerStyle: 'bg-[#1D1738] text-white border-b border-rose-500/40',
      accentBorder: 'border-t-4 border-t-rose-400',
      iconWrap: 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/40',
      stancePill: 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/40',
    }
  }
  if (lower.includes('brand') || lower.includes('fit') || lower.includes('content') || lower.includes('creative')) {
    return {
      code: 'SEAT 03 · BRAND & RESONANCE',
      Icon: ScaleIcon,
      headerStyle: 'bg-[#1D1738] text-white border-b border-violet-500/40',
      accentBorder: 'border-t-4 border-t-violet-500',
      iconWrap: 'bg-violet-500/25 text-violet-200 ring-1 ring-violet-400/40',
      stancePill: 'bg-violet-500/25 text-violet-200 ring-1 ring-violet-400/40',
    }
  }
  if (lower.includes('growth') || lower.includes('strateg') || lower.includes('roi') || index === 0) {
    return {
      code: 'SEAT 01 · GROWTH & ALLOCATION',
      Icon: TrendingUpIcon,
      headerStyle: 'bg-[#100D24] text-white border-b border-cyan-500/40',
      accentBorder: 'border-t-4 border-t-cyan-400',
      iconWrap: 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40',
      stancePill: 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40',
    }
  }
  const fallbacks = [
    {
      code: 'SEAT 01 · GROWTH',
      Icon: TrendingUpIcon,
      headerStyle: 'bg-[#100D24] text-white border-b border-cyan-500/40',
      accentBorder: 'border-t-4 border-t-cyan-400',
      iconWrap: 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40',
      stancePill: 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40',
    },
    {
      code: 'SEAT 02 · RISK',
      Icon: ShieldCheckIcon,
      headerStyle: 'bg-[#1D1738] text-white border-b border-rose-500/40',
      accentBorder: 'border-t-4 border-t-rose-400',
      iconWrap: 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/40',
      stancePill: 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/40',
    },
    {
      code: 'SEAT 03 · BRAND FIT',
      Icon: ScaleIcon,
      headerStyle: 'bg-[#1D1738] text-white border-b border-violet-500/40',
      accentBorder: 'border-t-4 border-t-violet-500',
      iconWrap: 'bg-violet-500/25 text-violet-200 ring-1 ring-violet-400/40',
      stancePill: 'bg-violet-500/25 text-violet-200 ring-1 ring-violet-400/40',
    },
  ]
  return fallbacks[index % fallbacks.length]
}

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
  backendStatus = 'idle',
  intelligenceOverview = null,
}) {
  const [expandedEvidence, setExpandedEvidence] = useState({
    ml: true,
    influemo: false,
    portfolio: false,
  })

  if (loadingCampaign && !activeCampaign?.aiAnalysis) {
    return <CouncilSkeleton />
  }

  if (loadError && !activeCampaign) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <h1 className="text-lg font-bold text-rose-900">Could not load AI Decision Council</h1>
        <p className="mt-2 text-sm text-rose-700">{loadError}</p>
        <div className="mt-5 flex justify-center gap-3">
          {onRetryLoad && (
            <button
              type="button"
              onClick={onRetryLoad}
              className="min-h-[40px] cursor-pointer rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600"
            >
              Retry
            </button>
          )}
          <button
            type="button"
            onClick={onGoToBuilder}
            className="min-h-[40px] cursor-pointer rounded-lg border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-100"
          >
            Open Campaign Builder
          </button>
        </div>
      </div>
    )
  }

  if (!activeCampaign) {
    return (
      <div className="sw-dark-hero mx-auto max-w-2xl p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-violet-400/40 bg-violet-500/20 text-violet-200">
          <CouncilIcon className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-white">AI Decision Council</h1>
        <p className="mt-2 text-sm text-slate-300">
          Create a campaign brief in Campaign Builder first so our ML model, InfluEmo engine, and three-member AI Council can evaluate it using verified evidence.
        </p>
        <button
          type="button"
          onClick={onGoToBuilder}
          className="mt-6 inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-600 px-5 py-2 text-sm font-semibold text-white"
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

  const portfolioEvidence = attachedPortfolio || aiAnalysis?.portfolio_summary
  const contentIntel = aiAnalysis?.content_intelligence
  const councilMembers = aiAnalysis?.decision_council || []

  // Strictly compare actual returned stance strings without manufacturing scores
  const normalizedStances = councilMembers.map((m) => String(m.stance || '').trim().toLowerCase())
  const uniqueStanceCount = new Set(normalizedStances.filter(Boolean)).size

  return (
    <div className="sw-enter mx-auto max-w-6xl space-y-6">
      {/* Dark Council Chamber Header */}
      <section className="sw-dark-hero p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-violet-500/25 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-violet-200 ring-1 ring-violet-400/40">
                THREE-MEMBER AI COUNCIL
              </span>
              <span className="font-mono text-[11px] text-cyan-300">
                Gemini Primary · Groq Fallback · Evidence-Grounded
              </span>
            </div>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-white">
              AI Decision Council
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Active Brief:{' '}
              <span className="font-semibold text-white">{activeCampaign.name}</span> ·{' '}
              <span className="font-mono text-emerald-300">{formatINR(activeCampaign.budgetInr)}</span> ·{' '}
              {activeCampaign.objective} · {activeCampaign.riskPreference} Risk
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onGoToSummary}
              className="min-h-[40px] cursor-pointer rounded-lg border border-[#2E2554] bg-[#1D1738] px-4 py-2 text-sm font-semibold text-slate-200 hover:border-violet-400/60"
            >
              View Summary
            </button>
            <button
              type="button"
              onClick={() => onRunCouncil(activeCampaign)}
              disabled={loading}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-950/50 transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <SparklesIcon className="h-4 w-4" />
              <span>
                {loading
                  ? 'Convening Council…'
                  : aiAnalysis
                    ? 'Re-run Decision Council'
                    : 'Convene AI Decision Council'}
              </span>
            </button>
          </div>
        </div>

        {loading && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-cyan-400/35 bg-[#100D24]/80 px-4 py-3 text-xs text-cyan-200"
          >
            <span className="font-semibold text-white">Pipeline Executing:</span>
            <span className="font-mono">1. Zenodo V2 ML</span>
            <span aria-hidden="true">→</span>
            <span className="font-mono">2. InfluEmo Scoring</span>
            <span aria-hidden="true">→</span>
            <span className="font-mono">3. Gemini / Groq 3-Member Council</span>
          </div>
        )}

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-100">
            {error}
          </div>
        )}
      </section>

      {/* Expandable Intelligence Network */}
      <IntelligenceNetworkPanel
        activeCampaign={activeCampaign}
        attachedPortfolio={attachedPortfolio}
        backendStatus={backendStatus}
        intelligenceOverview={intelligenceOverview}
        contextLabel="Council Evidence Graph"
      />

      {/* Expandable Evidence Cards (ML + InfluEmo + Portfolio) */}
      <section aria-label="Expandable Quantitative Evidence" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#100D24]">
            Expandable Evidence Cards Grounding the Council
          </h2>
          <span className="text-xs text-slate-500">
            Click any card to inspect exact backend inputs and outputs
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {/* Card 1: ML Evidence */}
          <div className="sw-panel overflow-hidden border-l-4 border-l-cyan-500">
            <button
              type="button"
              aria-expanded={expandedEvidence.ml}
              onClick={() => setExpandedEvidence((p) => ({ ...p, ml: !p.ml }))}
              className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-left hover:bg-[#F7F5FC]"
            >
              <div>
                <span className="font-mono text-[10px] font-semibold text-cyan-800">
                  EVIDENCE 01 · ZENODO ML
                </span>
                <p className="text-xs font-bold text-[#100D24]">
                  {aiAnalysis?.ml_context
                    ? `${Number(aiAnalysis.ml_context.predicted_likes).toLocaleString('en-IN')} likes · ${Number(aiAnalysis.ml_context.predicted_comments).toLocaleString('en-IN')} comments`
                    : activeCampaign.mlPrediction
                      ? `${activeCampaign.mlPrediction.predicted_likes} likes · ${activeCampaign.mlPrediction.predicted_comments} comments`
                      : 'Pending Council Run'}
                </p>
              </div>
              <ChevronDownIcon className={`h-4 w-4 text-slate-500 transition-transform ${expandedEvidence.ml ? 'rotate-180' : ''}`} />
            </button>
            {expandedEvidence.ml && (
              <div className="border-t border-violet-100 bg-[#F7F5FC] p-3 text-xs text-slate-700">
                {aiAnalysis?.ml_context || activeCampaign.mlPrediction ? (
                  <p>
                    Followers:{' '}
                    <span className="font-mono font-semibold">
                      {(
                        aiAnalysis?.ml_context?.user_followers ??
                        activeCampaign.mlPrediction?.inputs?.user_followers
                      )?.toLocaleString('en-IN')}
                    </span>{' '}
                    · {(aiAnalysis?.ml_context?.sponsored ?? activeCampaign.mlPrediction?.inputs?.sponsored) === 1 ? 'Sponsored' : 'Unsponsored'}. Predicts likes &amp; comments only.
                  </p>
                ) : (
                  <p>
                    Will evaluate {followers.toLocaleString('en-IN')} followers ({sponsored === 1 ? 'Sponsored' : 'Organic'}) when convened.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Card 2: InfluEmo Evidence */}
          <div className="sw-panel overflow-hidden border-l-4 border-l-violet-500">
            <button
              type="button"
              aria-expanded={expandedEvidence.influemo}
              onClick={() => setExpandedEvidence((p) => ({ ...p, influemo: !p.influemo }))}
              className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-left hover:bg-[#F7F5FC]"
            >
              <div>
                <span className="font-mono text-[10px] font-semibold text-violet-800">
                  EVIDENCE 02 · INFLUEMO
                </span>
                <p className="text-xs font-bold text-[#100D24]">
                  {contentIntel
                    ? `${contentIntel.resonance_score} / 100 (${contentIntel.matched_influemo_domain})`
                    : 'Computed on Council Run'}
                </p>
              </div>
              <ChevronDownIcon className={`h-4 w-4 text-slate-500 transition-transform ${expandedEvidence.influemo ? 'rotate-180' : ''}`} />
            </button>
            {expandedEvidence.influemo && (
              <div className="border-t border-violet-100 bg-[#F7F5FC] p-3 text-xs text-slate-700">
                {contentIntel ? (
                  <p>
                    Objective Fit <span className="font-mono font-semibold">{contentIntel.sub_scores?.objective_alignment}%</span> · Domain Tone Similarity{' '}
                    <span className="font-mono font-semibold">{contentIntel.sub_scores?.domain_tone_similarity}%</span>.
                  </p>
                ) : (
                  <p>Brief Plutchik emotion vector is scored automatically when convening the Council.</p>
                )}
              </div>
            )}
          </div>

          {/* Card 3: Deterministic Portfolio Evidence */}
          <div className="sw-panel overflow-hidden border-l-4 border-l-emerald-500">
            <button
              type="button"
              aria-expanded={expandedEvidence.portfolio}
              onClick={() => setExpandedEvidence((p) => ({ ...p, portfolio: !p.portfolio }))}
              className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-left hover:bg-[#F7F5FC]"
            >
              <div>
                <span className="font-mono text-[10px] font-semibold text-emerald-800">
                  EVIDENCE 03 · OPTIMIZER
                </span>
                <p className="text-xs font-bold text-[#100D24]">
                  {portfolioEvidence?.primary_portfolio
                    ? `${portfolioEvidence.primary_portfolio.selected_count} creators · ${formatINR(portfolioEvidence.primary_portfolio.total_spend_inr)}`
                    : 'No Portfolio Attached'}
                </p>
              </div>
              <ChevronDownIcon className={`h-4 w-4 text-slate-500 transition-transform ${expandedEvidence.portfolio ? 'rotate-180' : ''}`} />
            </button>
            {expandedEvidence.portfolio && (
              <div className="space-y-2 border-t border-violet-100 bg-[#F7F5FC] p-3 text-xs text-slate-700">
                {portfolioEvidence?.primary_portfolio ? (
                  <p>
                    {portfolioEvidence.is_synthetic_demo ? 'Synthetic Demo Pricing · ' : ''}
                    {portfolioEvidence.primary_portfolio.aggregated_predicted_likes} est. likes across selected creators.
                  </p>
                ) : (
                  <p>Run Portfolio Simulator to attach deterministic creator allocations.</p>
                )}
                {onGoToSimulator && (
                  <button
                    type="button"
                    onClick={onGoToSimulator}
                    className="cursor-pointer font-semibold text-violet-700 hover:underline"
                  >
                    {portfolioEvidence?.primary_portfolio ? 'Adjust in Simulator' : 'Open Portfolio Simulator'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {aiAnalysis?.ml_context && <MLContextBanner mlContext={aiAnalysis.ml_context} />}
      </section>

      {/* Three-Member Council Chamber */}
      {aiAnalysis ? (
        <>
          {/* Actual Data-Driven Stance Alignment Strip */}
          {councilMembers.length > 0 && (
            <section className="sw-dark-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2E2554] pb-3">
                <div>
                  <span className="font-mono text-[11px] font-semibold text-cyan-300">
                    ACTUAL STANCE COMPARISON (FROM LLM RESPONSE)
                  </span>
                  <p className="mt-0.5 text-xs text-slate-300">
                    {uniqueStanceCount === 1
                      ? `All ${councilMembers.length} council members returned the same stance.`
                      : `Council members returned ${uniqueStanceCount} distinct stances across ${councilMembers.length} seats.`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  {aiAnalysis.fallback_used && (
                    <span
                      title={aiAnalysis.fallback_reason || undefined}
                      className="rounded border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 font-semibold text-amber-200"
                    >
                      Fallback Active
                    </span>
                  )}
                  <span
                    className={`rounded border px-2.5 py-0.5 font-semibold ${
                      aiAnalysis.provider_used === 'groq'
                        ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                        : 'border-violet-400/50 bg-violet-500/20 text-violet-200'
                    }`}
                  >
                    {formatAIProviderLabel(aiAnalysis.provider_used)} · {aiAnalysis.model_used}
                  </span>
                </div>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {councilMembers.map((m, idx) => {
                  const id = getMemberVisualIdentity(m.role, idx)
                  const Icon = id.Icon
                  const matchesFirst =
                    normalizedStances[idx] && normalizedStances[idx] === normalizedStances[0]
                  return (
                    <div
                      key={m.role}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#2E2554] bg-[#100D24] px-3.5 py-2.5 text-xs"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Icon className="h-4 w-4 shrink-0 text-cyan-300" />
                        <span className="truncate font-semibold text-white">{m.role}</span>
                      </span>
                      <span
                        className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          uniqueStanceCount === 1
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : matchesFirst
                              ? 'bg-cyan-500/20 text-cyan-200'
                              : 'bg-amber-500/20 text-amber-200'
                        }`}
                      >
                        {m.stance}
                      </span>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* Three Visually Distinct Personality Cards */}
          <section className="grid gap-4 md:grid-cols-3">
            {councilMembers.map((member, idx) => {
              const identity = getMemberVisualIdentity(member.role, idx)
              const PersonaIcon = identity.Icon
              return (
                <article
                  key={member.role}
                  className={`sw-panel flex flex-col justify-between overflow-hidden ${identity.accentBorder}`}
                >
                  <div>
                    <div className={`space-y-2.5 px-4 py-3.5 ${identity.headerStyle}`}>
                      <div className="flex items-center gap-2.5">
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${identity.iconWrap}`}>
                          <PersonaIcon className="h-4 w-4" />
                        </span>
                        <span className="font-mono text-[10px] font-semibold tracking-wider text-slate-300">
                          {identity.code}
                        </span>
                      </div>
                      <div>
                        <span className={`inline-block rounded px-2.5 py-0.5 text-[11px] font-semibold ${identity.stancePill}`}>
                          {member.stance}
                        </span>
                      </div>
                    </div>

                    <div className="p-5">
                      <h3 className="text-base font-bold text-[#100D24]">{member.role}</h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
                        {member.rationale}
                      </p>
                    </div>
                  </div>

                  <div className="mx-5 mb-5 rounded-xl border border-[#E4DDF4] bg-[#F7F5FC] p-3.5">
                    <span className="block font-mono text-[10px] font-semibold text-violet-800">
                      RECOMMENDED ACTION
                    </span>
                    <p className="mt-1 text-xs font-medium leading-relaxed text-[#100D24]">
                      {member.action_item}
                    </p>
                  </div>
                </article>
              )
            })}
          </section>

          <section className="sw-panel bg-[#F7F5FC] p-6">
            <StrategicIntelligenceGrid aiAnalysis={aiAnalysis} />
          </section>
        </>
      ) : (
        <section className="sw-panel border-dashed p-8 text-center">
          <p className="text-sm text-slate-600">
            Click <strong>Convene AI Decision Council</strong> above to run the ML engagement model, score InfluEmo resonance, and persist three distinct AI perspectives in Neon PostgreSQL.
          </p>
        </section>
      )}
    </div>
  )
}
