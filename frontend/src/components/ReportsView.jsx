import { useEffect, useState } from 'react'
import { formatAIProviderLabel, getIntelligenceOverview } from '../utils/api'
import { formatINR } from '../utils/storage'
import { ArrowRightIcon, DownloadIcon, PrinterIcon, SparklesIcon } from './Icons'
import BudgetAllocationCharts from './charts/BudgetAllocationCharts'
import ModelEvaluationChart from './charts/ModelEvaluationChart'

function csvEscape(val) {
  const str = String(val ?? '')
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export default function ReportsView({
  activeCampaign,
  campaigns,
  attachedPortfolio,
  onOpenCampaignSummary,
  sharedOverview = null,
  sharedOverviewError = '',
  onRetryOverview,
  onToast,
}) {
  const [overview, setOverview] = useState(sharedOverview)
  const [overviewError, setOverviewError] = useState(sharedOverviewError)

  useEffect(() => {
    if (sharedOverview) {
      setOverview(sharedOverview)
      setOverviewError('')
      return
    }
    if (sharedOverviewError) {
      setOverviewError(sharedOverviewError)
      return
    }
    let cancelled = false
    getIntelligenceOverview()
      .then((data) => {
        if (!cancelled) {
          setOverview(data)
          setOverviewError('')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setOverviewError(err instanceof Error ? err.message : 'Unable to fetch corpus overview.')
        }
      })
    return () => {
      cancelled = true
    }
  }, [sharedOverview, sharedOverviewError])

  const savedPortfolio =
    attachedPortfolio || activeCampaign?.aiAnalysis?.portfolio_summary || null
  const contentIntel = activeCampaign?.aiAnalysis?.content_intelligence || null
  const aiAnalysis = activeCampaign?.aiAnalysis || null

  function handleExportJson() {
    const bundle = {
      exported_at: new Date().toISOString(),
      active_campaign: activeCampaign || null,
      attached_portfolio: savedPortfolio,
      system_intelligence: overview || null,
    }
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `spendwise-report-${activeCampaign?.id || 'workspace'}.json`
    link.click()
    URL.revokeObjectURL(url)
    onToast?.('Dossier JSON Exported', 'Saved executive bundle to Downloads.')
  }

  function handleExportPortfolioCsv() {
    const creators = savedPortfolio?.primary_portfolio?.selected_creators || []
    if (creators.length === 0) return
    const headers = ['Creator', 'Tier', 'Followers', 'Fee_INR', 'Sponsored', 'ML_Predicted_Likes', 'ML_Predicted_Comments']
    const rows = creators.map((c) =>
      [
        c.name,
        c.tier,
        c.user_followers,
        c.cost_inr,
        c.sponsored,
        c.predicted_likes,
        c.predicted_comments,
      ]
        .map(csvEscape)
        .join(',')
    )
    const csv = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `spendwise-portfolio-${activeCampaign?.id || 'allocation'}.csv`
    link.click()
    URL.revokeObjectURL(url)
    onToast?.('Portfolio CSV Exported', 'Saved creator allocation sheet to Downloads.')
  }

  const totalTokens = overview?.influemo_profiles?.total_tokens_scored ?? 1859046
  const mlEval = overview?.ml_evaluation || null

  return (
    <div className="sw-enter mx-auto max-w-6xl space-y-6">
      {/* Dark Executive Dossier Cover */}
      <section className="sw-dark-hero p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-amber-500/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-200 ring-1 ring-amber-400/40">
                EXECUTIVE INTELLIGENCE DOSSIER
              </span>
              <span className="font-mono text-[11px] text-cyan-300">
                PDF-Ready · CSV · JSON
              </span>
            </div>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-white">
              Adaptive Campaign Intelligence Reports
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-300">
              Board-ready report combining Neon PostgreSQL persistence, Zenodo V1 vs. V2 benchmarks, InfluEmo emotion scoring, and deterministic Branch-and-Bound allocations.
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#2E2554] bg-[#1D1738] px-3.5 py-2 text-xs font-semibold text-white hover:border-violet-400"
            >
              <PrinterIcon className="h-3.5 w-3.5 text-cyan-300" />
              <span>Print / PDF</span>
            </button>
            {savedPortfolio?.primary_portfolio?.selected_creators?.length > 0 && (
              <button
                type="button"
                onClick={handleExportPortfolioCsv}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
              >
                <DownloadIcon className="h-3.5 w-3.5" />
                <span>Portfolio CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
            >
              <DownloadIcon className="h-3.5 w-3.5" />
              <span>Export Dossier JSON</span>
            </button>
          </div>
        </div>
      </section>

      {/* Active Campaign Dossier */}
      {activeCampaign ? (
        <section className="sw-panel space-y-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-[#100D24]">{activeCampaign.name}</h2>
              <p className="text-xs text-slate-600">
                {activeCampaign.category} · {activeCampaign.objective} ·{' '}
                <span className="font-mono font-semibold text-[#100D24]">
                  {formatINR(activeCampaign.budgetInr)}
                </span>{' '}
                · {activeCampaign.riskPreference} Risk
              </p>
            </div>
            {onOpenCampaignSummary && (
              <button
                type="button"
                onClick={onOpenCampaignSummary}
                className="no-print inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-violet-200 px-3.5 py-1.5 text-xs font-semibold text-violet-900 hover:bg-violet-50"
              >
                <span>Open Full Summary</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-cyan-200 bg-cyan-50/60 p-4 text-xs">
              <span className="font-semibold text-cyan-900">ML Engagement Estimate</span>
              {activeCampaign.mlPrediction ? (
                <p className="mt-2 font-mono text-base font-bold text-[#100D24] tabular-nums">
                  {activeCampaign.mlPrediction.predicted_likes.toLocaleString('en-IN')} likes ·{' '}
                  {activeCampaign.mlPrediction.predicted_comments.toLocaleString('en-IN')} comments
                </p>
              ) : (
                <p className="mt-2 text-slate-600">Not generated yet</p>
              )}
            </div>

            <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-4 text-xs">
              <span className="font-semibold text-violet-900">InfluEmo Resonance</span>
              {contentIntel ? (
                <p className="mt-2 font-mono text-base font-bold text-violet-800 tabular-nums">
                  {contentIntel.resonance_score} / 100 ({contentIntel.matched_influemo_domain})
                </p>
              ) : (
                <p className="mt-2 text-slate-600">Run AI Decision Council or Content Lab</p>
              )}
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs">
              <span className="font-semibold text-emerald-900">Portfolio Allocation</span>
              {savedPortfolio?.primary_portfolio ? (
                <p className="mt-2 font-mono text-base font-bold text-emerald-800 tabular-nums">
                  {savedPortfolio.primary_portfolio.selected_count} creators ·{' '}
                  {formatINR(savedPortfolio.primary_portfolio.total_spend_inr)}
                  {savedPortfolio.is_synthetic_demo ? ' (Synthetic Demo)' : ''}
                </p>
              ) : (
                <p className="mt-2 text-slate-600">Run Portfolio Simulator to attach</p>
              )}
            </div>
          </div>

          {contentIntel?.sub_scores && (
            <div className="grid gap-3 rounded-xl border border-[#E4DDF4] bg-[#F7F5FC] p-4 sm:grid-cols-3">
              {[
                { label: 'Objective Alignment', val: contentIntel.sub_scores.objective_alignment, color: 'bg-cyan-500' },
                { label: 'Domain Tone Similarity', val: contentIntel.sub_scores.domain_tone_similarity, color: 'bg-violet-600' },
                { label: 'Sentiment Balance', val: contentIntel.sub_scores.sentiment_balance, color: 'bg-emerald-500' },
              ].map((s) => (
                <div key={s.label} className="text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-700">{s.label}</span>
                    <span className="font-mono font-bold text-[#100D24]">{s.val}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white">
                    <div className={`h-full rounded-full ${s.color}`} style={{ width: `${s.val}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {savedPortfolio?.primary_portfolio?.selected_creators?.length > 0 && (
            <div className="space-y-4">
              <BudgetAllocationCharts
                selectedCreators={savedPortfolio.primary_portfolio.selected_creators}
                totalSpendInr={savedPortfolio.primary_portfolio.total_spend_inr}
                remainingBudgetInr={savedPortfolio.primary_portfolio.remaining_budget_inr}
              />

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <caption className="mb-2 text-left font-bold text-[#100D24]">
                    Selected Creator Allocation ({savedPortfolio.primary_portfolio.portfolio_name})
                  </caption>
                  <thead className="border-b border-[#E4DDF4] text-[11px] uppercase text-slate-500">
                    <tr>
                      <th scope="col" className="py-2 pr-3">Creator</th>
                      <th scope="col" className="py-2 pr-3">Tier</th>
                      <th scope="col" className="py-2 pr-3">Followers</th>
                      <th scope="col" className="py-2 pr-3">Fee (INR)</th>
                      <th scope="col" className="py-2 pr-3">ML Likes</th>
                      <th scope="col" className="py-2 pr-3">ML Comments</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-violet-50">
                    {savedPortfolio.primary_portfolio.selected_creators.map((c) => (
                      <tr key={c.name}>
                        <td className="py-2 pr-3 font-semibold text-[#100D24]">{c.name}</td>
                        <td className="py-2 pr-3 text-slate-600">{c.tier}</td>
                        <td className="py-2 pr-3 font-mono tabular-nums">{c.user_followers?.toLocaleString('en-IN')}</td>
                        <td className="py-2 pr-3 font-mono font-semibold text-emerald-800 tabular-nums">{formatINR(c.cost_inr)}</td>
                        <td className="py-2 pr-3 font-mono text-cyan-800 tabular-nums">{c.predicted_likes}</td>
                        <td className="py-2 pr-3 font-mono text-violet-800 tabular-nums">{c.predicted_comments}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {aiAnalysis?.decision_council?.length > 0 && (
            <div className="space-y-3 border-t border-violet-100 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#100D24]">
                  <SparklesIcon className="h-4 w-4 text-violet-600" />
                  <span>AI Decision Council Summary</span>
                </h3>
                <span className="font-mono text-[11px] text-slate-600">
                  {formatAIProviderLabel(aiAnalysis.provider_used)} · {aiAnalysis.model_used}
                  {aiAnalysis.fallback_used ? ' · Fallback' : ''}
                </span>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {aiAnalysis.decision_council.map((m) => (
                  <div key={m.role} className="rounded-xl border border-[#E4DDF4] bg-[#F7F5FC] p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#100D24]">{m.role}</span>
                      <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-900 ring-1 ring-violet-200">
                        {m.stance}
                      </span>
                    </div>
                    <p className="mt-2 leading-relaxed text-slate-700">{m.rationale}</p>
                    <p className="mt-2 font-medium text-[#100D24]">Action: {m.action_item}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="sw-panel border-dashed p-8 text-center text-sm text-slate-600">
          Select or create a campaign in Dashboard / Campaign Builder to render its full executive dossier.
        </section>
      )}

      {/* Visual Model Comparison + Corpus Inventory */}
      <section className="sw-panel space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#100D24]">
            Model Evaluation, Corpus Inventory &amp; Responsible-Use Boundary
          </h2>
          {overviewError && (
            <div className="flex items-center gap-2 text-xs text-rose-700">
              <span>{overviewError}</span>
              {onRetryOverview && (
                <button
                  type="button"
                  onClick={onRetryOverview}
                  className="cursor-pointer rounded border border-rose-200 px-2 py-0.5 font-semibold"
                >
                  Retry
                </button>
              )}
            </div>
          )}
        </div>

        <div className="grid gap-4 text-xs sm:grid-cols-3">
          <div className="sw-dark-card p-4">
            <span className="font-semibold text-slate-300">Persisted Campaigns</span>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-300 tabular-nums">
              {campaigns.length}
            </p>
            <p className="mt-1 text-slate-400">Stored in Neon PostgreSQL</p>
          </div>
          <div className="sw-dark-card p-4">
            <span className="font-semibold text-slate-300">Zenodo Training Corpus</span>
            <p className="mt-1 font-mono text-2xl font-bold text-cyan-300">57,840 posts</p>
            <p className="mt-1 text-slate-400">
              39,880 creators · {mlEval?.targets?.likes?.v2_selected_model || 'Group-validated V2'}
            </p>
          </div>
          <div className="sw-dark-card p-4">
            <span className="font-semibold text-slate-300">InfluEmo Lexicon Corpus</span>
            <p className="mt-1 font-mono text-2xl font-bold text-violet-300 tabular-nums">
              {Number(totalTokens).toLocaleString('en-IN')} tokens
            </p>
            <p className="mt-1 text-slate-400">4 domains · Plutchik 8-emotion benchmark</p>
          </div>
        </div>

        {mlEval?.targets && <ModelEvaluationChart mlEval={mlEval} />}

        <p className="rounded-xl border border-amber-300 bg-amber-50/80 p-3.5 text-xs leading-relaxed text-amber-950">
          <strong>Responsible-Use Boundary:</strong> SpendWise AI strictly separates ML predictions (post likes &amp; comments only), InfluEmo descriptive emotion benchmarks, deterministic branch-and-bound optimization over user-provided fees, and AI Decision Council qualitative strategic guidance. It never fabricates views, reach, conversions, or ROI.
        </p>
      </section>
    </div>
  )
}
