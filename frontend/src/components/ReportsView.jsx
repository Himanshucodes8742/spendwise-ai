import { useEffect, useState } from 'react'
import { getIntelligenceOverview } from '../utils/api'
import { formatINR } from '../utils/storage'
import { ArrowRightIcon, SparklesIcon } from './Icons'

export default function ReportsView({
  activeCampaign,
  campaigns,
  attachedPortfolio,
  onOpenCampaignSummary,
}) {
  const [overview, setOverview] = useState(null)

  useEffect(() => {
    let cancelled = false
    getIntelligenceOverview()
      .then((data) => {
        if (!cancelled) setOverview(data)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  function handleExportJson() {
    const bundle = {
      exported_at: new Date().toISOString(),
      active_campaign: activeCampaign || null,
      attached_portfolio: attachedPortfolio || activeCampaign?.aiAnalysis?.portfolio_summary || null,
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
  }

  const savedPortfolio =
    attachedPortfolio || activeCampaign?.aiAnalysis?.portfolio_summary || null
  const contentIntel = activeCampaign?.aiAnalysis?.content_intelligence || null

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <SparklesIcon className="h-3.5 w-3.5" />
              <span>Evidence-Backed Campaign Dossier</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              Adaptive Campaign Intelligence Reports
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Exportable executive summary combining Neon campaign history, Zenodo ML predictions,
              InfluEmo lexical resonance, and deterministic portfolio allocations.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportJson}
            className="cursor-pointer self-start rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-600"
          >
            Export Report JSON
          </button>
        </div>
      </section>

      {activeCampaign ? (
        <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{activeCampaign.name}</h2>
              <p className="text-xs text-slate-500">
                {activeCampaign.category} · {activeCampaign.objective} ·{' '}
                {formatINR(activeCampaign.budgetInr)} · {activeCampaign.riskPreference} Risk
              </p>
            </div>
            {onOpenCampaignSummary && (
              <button
                type="button"
                onClick={onOpenCampaignSummary}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span>Open Full Summary</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
              <span className="font-semibold text-slate-500 uppercase">
                ML Engagement Estimate
              </span>
              {activeCampaign.mlPrediction ? (
                <p className="mt-2 text-base font-bold text-slate-900 tabular-nums">
                  {activeCampaign.mlPrediction.predicted_likes} likes ·{' '}
                  {activeCampaign.mlPrediction.predicted_comments} comments
                </p>
              ) : (
                <p className="mt-2 text-slate-500">Not generated yet</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
              <span className="font-semibold text-slate-500 uppercase">
                InfluEmo Resonance
              </span>
              {contentIntel ? (
                <p className="mt-2 text-base font-bold text-indigo-700 tabular-nums">
                  {contentIntel.resonance_score} / 100 ({contentIntel.matched_influemo_domain})
                </p>
              ) : (
                <p className="mt-2 text-slate-500">Run AI Analysis or Content Lab</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
              <span className="font-semibold text-slate-500 uppercase">
                Portfolio Allocation
              </span>
              {savedPortfolio?.primary_portfolio ? (
                <p className="mt-2 text-base font-bold text-emerald-700 tabular-nums">
                  {savedPortfolio.primary_portfolio.selected_count} creators ·{' '}
                  {formatINR(savedPortfolio.primary_portfolio.total_spend_inr)}
                </p>
              ) : (
                <p className="mt-2 text-slate-500">Run Portfolio Simulator to attach</p>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          Select or create a campaign in the Dashboard / Builder to view its intelligence dossier.
        </section>
      )}

      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
        <h2 className="text-base font-semibold text-slate-900">
          System Inventory &amp; Responsible-Use Statement
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="font-semibold text-slate-500 uppercase">Persisted Campaigns</span>
            <p className="mt-1 text-2xl font-bold text-slate-900">{campaigns.length}</p>
            <p className="mt-1 text-slate-500">Stored in Neon PostgreSQL</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="font-semibold text-slate-500 uppercase">Zenodo Training Corpus</span>
            <p className="mt-1 text-2xl font-bold text-slate-900">57,840 posts</p>
            <p className="mt-1 text-slate-500">39,880 creators · Group-validated</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="font-semibold text-slate-500 uppercase">InfluEmo Lexicon Corpus</span>
            <p className="mt-1 text-2xl font-bold text-slate-900">1,859,046 tokens</p>
            <p className="mt-1 text-slate-500">4 domains · Plutchik 8-emotion benchmark</p>
          </div>
        </div>
        <p className="mt-4 text-xs text-slate-600">
          <strong>Responsible-Use Boundary:</strong> SpendWise AI strictly separates ML predictions
          (post likes &amp; comments only), InfluEmo descriptive emotion benchmarks, deterministic
          branch-and-bound optimization over user-provided fees, and AI Decision Council qualitative
          strategic guidance. It never fabricates views, reach, conversions, or ROI.
        </p>
      </section>
    </div>
  )
}
