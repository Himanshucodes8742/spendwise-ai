import { useEffect, useId, useState } from 'react'
import { getSyntheticDemoCandidates, optimizePortfolio } from '../utils/api'
import { formatINR, OBJECTIVE_OPTIONS } from '../utils/storage'
import AnimatedNumber from './AnimatedNumber'
import { ArrowRightIcon, SparklesIcon } from './Icons'
import BudgetAllocationCharts from './charts/BudgetAllocationCharts'
import PortfolioScatterChart from './charts/PortfolioScatterChart'

const TIER_OPTIONS = [
  { value: 'Nano', label: 'Nano (<10K)', pill: 'border-cyan-400 bg-cyan-50 text-cyan-900' },
  { value: 'Micro', label: 'Micro (10K–100K)', pill: 'border-violet-400 bg-violet-50 text-violet-900' },
  { value: 'Mid-tier', label: 'Mid-tier (100K–500K)', pill: 'border-emerald-400 bg-emerald-50 text-emerald-900' },
  { value: 'Macro', label: 'Macro (500K+)', pill: 'border-amber-400 bg-amber-50 text-amber-950' },
]

function inferTierBadge(followers) {
  const f = Number(followers) || 0
  if (f < 10000) return { label: 'Nano', cls: 'bg-cyan-100 text-cyan-900' }
  if (f < 100000) return { label: 'Micro', cls: 'bg-violet-100 text-violet-900' }
  if (f < 500000) return { label: 'Mid-tier', cls: 'bg-emerald-100 text-emerald-900' }
  return { label: 'Macro', cls: 'bg-amber-100 text-amber-950' }
}

export default function PortfolioSimulatorView({
  activeCampaign,
  attachedPortfolio,
  onAttachPortfolioToCouncil,
}) {
  const ids = {
    budget: useId(),
    objective: useId(),
    minC: useId(),
    maxC: useId(),
    model: useId(),
    newName: useId(),
    newFollowers: useId(),
    newCost: useId(),
    newSponsored: useId(),
  }

  const [totalBudgetInr, setTotalBudgetInr] = useState(
    String(activeCampaign?.budgetInr || 300000)
  )
  const [objective, setObjective] = useState(
    activeCampaign?.objective || 'Engagement'
  )
  const [minCreators, setMinCreators] = useState('2')
  const [maxCreators, setMaxCreators] = useState('4')
  const [requiredTiers, setRequiredTiers] = useState([])
  const [modelVersion, setModelVersion] = useState('v2')

  const [candidates, setCandidates] = useState([
    { name: 'Creator 1 (Custom)', user_followers: 18000, cost_inr: 35000, sponsored: 1 },
    { name: 'Creator 2 (Custom)', user_followers: 55000, cost_inr: 75000, sponsored: 1 },
    { name: 'Creator 3 (Custom)', user_followers: 140000, cost_inr: 150000, sponsored: 1 },
  ])
  const [isSyntheticDemo, setIsSyntheticDemo] = useState(false)

  const [newName, setNewName] = useState('')
  const [newFollowers, setNewFollowers] = useState('25000')
  const [newCost, setNewCost] = useState('40000')
  const [newSponsored, setNewSponsored] = useState(1)

  const [loadingDemo, setLoadingDemo] = useState(false)
  const [optimizing, setOptimizing] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(attachedPortfolio || null)
  const [selectedPortfolioIndex, setSelectedPortfolioIndex] = useState(0)

  useEffect(() => {
    if (!activeCampaign) return
    setTotalBudgetInr(String(activeCampaign.budgetInr || 300000))
    setObjective(activeCampaign.objective || 'Engagement')
  }, [activeCampaign?.id])

  function toggleTier(tier) {
    setRequiredTiers((prev) =>
      prev.includes(tier) ? prev.filter((t) => t !== tier) : [...prev, tier]
    )
  }

  async function handleLoadSyntheticDemo() {
    setLoadingDemo(true)
    setError('')
    try {
      const data = await getSyntheticDemoCandidates()
      setCandidates(data.candidates || [])
      setIsSyntheticDemo(true)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load synthetic demo candidates.'
      )
    } finally {
      setLoadingDemo(false)
    }
  }

  function handleAddCandidate(e) {
    e.preventDefault()
    const trimmed = newName.trim() || `Custom Creator ${candidates.length + 1}`
    const followers = Number(newFollowers)
    const cost = Number(newCost)
    if (!Number.isInteger(followers) || followers < 0) {
      setError('Followers must be a whole integer ≥ 0.')
      return
    }
    if (!Number.isFinite(cost) || cost <= 0) {
      setError('Creator fee (INR) must be greater than 0.')
      return
    }
    if (candidates.length >= 24) {
      setError('Maximum 24 candidates allowed for exact branch-and-bound optimization.')
      return
    }
    setError('')
    setCandidates((prev) => [
      ...prev,
      { name: trimmed, user_followers: followers, cost_inr: cost, sponsored: Number(newSponsored) },
    ])
    setNewName('')
  }

  function handleRemoveCandidate(idx) {
    setCandidates((prev) => prev.filter((_, i) => i !== idx))
  }

  async function handleOptimize() {
    const budget = Number(totalBudgetInr)
    const minC = Number(minCreators)
    const maxC = maxCreators ? Number(maxCreators) : null

    if (!Number.isFinite(budget) || budget <= 0) {
      setError('Total budget (INR) must be greater than 0.')
      return
    }
    if (!Number.isInteger(minC) || minC < 1) {
      setError('Minimum creators must be at least 1.')
      return
    }
    if (candidates.length === 0) {
      setError('Add at least one candidate creator before running optimization.')
      return
    }

    setOptimizing(true)
    setError('')
    try {
      const optimized = await optimizePortfolio({
        total_budget_inr: budget,
        objective,
        candidates,
        min_creators: minC,
        max_creators: maxC,
        required_tiers: requiredTiers.length > 0 ? requiredTiers : null,
        model_version: modelVersion,
        is_synthetic_demo: isSyntheticDemo,
      })
      setResult(optimized)
      setSelectedPortfolioIndex(0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Optimization failed.')
    } finally {
      setOptimizing(false)
    }
  }

  const allPortfolios = result?.primary_portfolio
    ? [result.primary_portfolio, ...(result.alternative_portfolios || [])]
    : []
  const viewedPortfolio = allPortfolios[selectedPortfolioIndex] || result?.primary_portfolio || null
  const primaryPortfolio = result?.primary_portfolio || null

  return (
    <div className="sw-enter mx-auto max-w-6xl space-y-6">
      {/* Dark Optimization Lab Header */}
      <section className="sw-dark-hero p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/40">
                0-1 BRANCH-AND-BOUND SOLVER
              </span>
              <span className="font-mono text-[11px] text-cyan-300">
                Exact Constrained Portfolio Engine
              </span>
            </div>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-white">
              Creator Portfolio Simulator
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-300">
              Enter actual creator quotes (or load labeled synthetic demo candidates) to solve the mathematically optimal allocation under budget and tier rules.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeCampaign && (
              <button
                type="button"
                onClick={() => {
                  setTotalBudgetInr(String(activeCampaign.budgetInr || 300000))
                  setObjective(activeCampaign.objective || 'Engagement')
                }}
                className="min-h-[38px] cursor-pointer rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
              >
                Sync Brief ({formatINR(activeCampaign.budgetInr)})
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Constraint & Candidate Pool Dock */}
        <section className="sw-panel space-y-5 border-t-4 border-t-emerald-500 p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#100D24]">
              1. Constraints &amp; Pool
            </h2>
            <span className="rounded bg-[#F0ECF9] px-2 py-0.5 font-mono text-[11px] font-semibold text-violet-900">
              Max 24 Creators
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={ids.budget} className="block text-xs font-semibold text-slate-800">
                Budget Ceiling (INR)
              </label>
              <input
                id={ids.budget}
                type="number"
                inputMode="numeric"
                value={totalBudgetInr}
                onChange={(e) => setTotalBudgetInr(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor={ids.objective} className="block text-xs font-semibold text-slate-800">
                Objective
              </label>
              <select
                id={ids.objective}
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {OBJECTIVE_OPTIONS.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={ids.minC} className="block text-xs font-semibold text-slate-800">
                Min Creators
              </label>
              <input
                id={ids.minC}
                type="number"
                min={1}
                max={24}
                value={minCreators}
                onChange={(e) => setMinCreators(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor={ids.maxC} className="block text-xs font-semibold text-slate-800">
                Max Creators
              </label>
              <input
                id={ids.maxC}
                type="number"
                min={1}
                max={24}
                value={maxCreators}
                onChange={(e) => setMaxCreators(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor={ids.model} className="block text-xs font-semibold text-slate-800">
              ML Scoring Engine
            </label>
            <select
              id={ids.model}
              value={modelVersion}
              onChange={(e) => setModelVersion(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="v2">V2 (Regularized Log-Target HGB — Recommended)</option>
              <option value="v1">V1 (Original Baseline HGB)</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800">Required Tiers</span>
              <span className="font-mono text-[10px] text-slate-500">
                {requiredTiers.length === 0 ? 'Any mix' : `${requiredTiers.length} locked`}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Required creator tiers">
              {TIER_OPTIONS.map((tier) => {
                const active = requiredTiers.includes(tier.value)
                return (
                  <button
                    key={tier.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTier(tier.value)}
                    className={`min-h-[32px] cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? tier.pill
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-[#F7F5FC]'
                    }`}
                  >
                    {tier.label}
                  </button>
                )
              })}
            </div>
          </div>

          <hr className="border-violet-100" />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#100D24]">
              2. Candidate Pool ({candidates.length})
            </h2>
            <button
              type="button"
              onClick={handleLoadSyntheticDemo}
              disabled={loadingDemo}
              className="min-h-[34px] cursor-pointer rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-950 hover:bg-amber-100"
            >
              {loadingDemo ? 'Loading…' : 'Load Synthetic Demo Pool'}
            </button>
          </div>

          {isSyntheticDemo && (
            <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-[11px] font-medium text-amber-950">
              <strong>Synthetic Demonstration Mode:</strong> Loaded creator fees are synthetic demo placeholders, not live market quotes.
            </div>
          )}

          <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {candidates.map((cand, idx) => {
              const tierBadge = inferTierBadge(cand.user_followers)
              return (
                <div
                  key={`${cand.name}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#E4DDF4] bg-[#F7F5FC] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate font-semibold text-[#100D24]">{cand.name}</p>
                      <span className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold ${tierBadge.cls}`}>
                        {tierBadge.label}
                      </span>
                      {isSyntheticDemo && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-amber-950">
                          Synthetic
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[11px] text-slate-600 tabular-nums">
                      {Number(cand.user_followers).toLocaleString('en-IN')} followers ·{' '}
                      {formatINR(cand.cost_inr)} · {cand.sponsored === 1 ? 'Sponsored' : 'Organic'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveCandidate(idx)}
                    aria-label={`Remove ${cand.name}`}
                    className="min-h-[30px] shrink-0 cursor-pointer rounded px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    Remove
                  </button>
                </div>
              )
            })}
          </div>

          <form onSubmit={handleAddCandidate} className="space-y-2.5 rounded-xl border border-[#E4DDF4] bg-[#F7F5FC] p-3.5">
            <span className="block text-[11px] font-semibold text-[#100D24]">
              Add Custom Creator Candidate
            </span>
            <div>
              <label htmlFor={ids.newName} className="sr-only">Creator name or handle</label>
              <input
                id={ids.newName}
                type="text"
                placeholder="Creator name / handle…"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor={ids.newFollowers} className="block text-[10px] font-medium text-slate-600">
                  Followers
                </label>
                <input
                  id={ids.newFollowers}
                  type="number"
                  value={newFollowers}
                  onChange={(e) => setNewFollowers(e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                />
              </div>
              <div>
                <label htmlFor={ids.newCost} className="block text-[10px] font-medium text-slate-600">
                  Fee (INR)
                </label>
                <input
                  id={ids.newCost}
                  type="number"
                  value={newCost}
                  onChange={(e) => setNewCost(e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                />
              </div>
              <div>
                <label htmlFor={ids.newSponsored} className="block text-[10px] font-medium text-slate-600">
                  Post Type
                </label>
                <select
                  id={ids.newSponsored}
                  value={newSponsored}
                  onChange={(e) => setNewSponsored(Number(e.target.value))}
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                >
                  <option value={1}>Sponsored</option>
                  <option value={0}>Organic</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="min-h-[36px] w-full cursor-pointer rounded-lg border border-violet-300 bg-white py-1.5 text-xs font-semibold text-violet-900 hover:bg-violet-50"
            >
              + Add Creator Quote
            </button>
          </form>

          {error && (
            <div role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-900">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleOptimize}
            disabled={optimizing}
            className="min-h-[44px] w-full cursor-pointer rounded-lg bg-gradient-to-r from-emerald-600 to-cyan-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-950/15 transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {optimizing ? 'Solving Exact Branch-and-Bound…' : 'Optimize Creator Portfolio'}
          </button>
        </section>

        {/* Right: Chromatic Optimization Stage */}
        <section className="sw-panel space-y-5 p-6 lg:col-span-7" aria-live="polite">
          {!viewedPortfolio ? (
            <div className="sw-dark-card flex h-full min-h-[420px] flex-col items-center justify-center p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
                <SparklesIcon className="h-6 w-6" />
              </div>
              <p className="mt-4 text-base font-bold text-white">
                Ready to solve exact creator allocation
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-300">
                Configure budget, tier locks, and creator fee quotes on the left, then click{' '}
                <strong className="text-emerald-300">Optimize Creator Portfolio</strong> to render the budget donut, efficiency scatter plot, and portfolio trade-offs.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-[#100D24]">
                      {viewedPortfolio.portfolio_name}
                    </h2>
                    {result.is_synthetic_demo && (
                      <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-950">
                        Synthetic Demo Pricing
                      </span>
                    )}
                    <span className="rounded bg-cyan-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-900">
                      {result.model_version_used}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{viewedPortfolio.rationale}</p>
                </div>

                {onAttachPortfolioToCouncil && (
                  <button
                    type="button"
                    onClick={() => onAttachPortfolioToCouncil(result)}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#100D24] px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700"
                  >
                    <span>Attach to AI Decision Council</span>
                    <ArrowRightIcon className="h-3.5 w-3.5 text-cyan-300" />
                  </button>
                )}
              </div>

              {/* Alternatives Selector + Comparison */}
              {allPortfolios.length > 1 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2" role="tablist" aria-label="Portfolio alternatives">
                    {allPortfolios.map((pf, idx) => (
                      <button
                        key={pf.portfolio_name}
                        type="button"
                        role="tab"
                        aria-selected={selectedPortfolioIndex === idx}
                        onClick={() => setSelectedPortfolioIndex(idx)}
                        className={`min-h-[34px] cursor-pointer rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                          selectedPortfolioIndex === idx
                            ? 'border-violet-600 bg-[#1D1738] text-white'
                            : 'border-[#E4DDF4] bg-white text-slate-700 hover:bg-[#F7F5FC]'
                        }`}
                      >
                        {idx === 0 ? 'Optimal: ' : 'Alt: '}
                        {pf.portfolio_name}
                      </button>
                    ))}
                  </div>

                  {selectedPortfolioIndex > 0 && primaryPortfolio && (
                    <div className="flex flex-wrap items-center gap-4 rounded-lg border border-violet-200 bg-violet-50/70 px-3.5 py-2 font-mono text-[11px] text-violet-950">
                      <span>Delta vs. Optimal:</span>
                      <span>
                        Spend:{' '}
                        {viewedPortfolio.total_spend_inr - primaryPortfolio.total_spend_inr >= 0
                          ? '+'
                          : ''}
                        {formatINR(viewedPortfolio.total_spend_inr - primaryPortfolio.total_spend_inr)}
                      </span>
                      <span>
                        Likes:{' '}
                        {viewedPortfolio.aggregated_predicted_likes - primaryPortfolio.aggregated_predicted_likes >= 0
                          ? '+'
                          : ''}
                        {(viewedPortfolio.aggregated_predicted_likes - primaryPortfolio.aggregated_predicted_likes).toFixed(1)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Dark Telemetry KPI Strip */}
              <div className="sw-dark-card grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
                <div>
                  <span className="text-[11px] text-slate-400">Selected Creators</span>
                  <p className="mt-1 font-mono text-xl font-bold text-white tabular-nums">
                    <AnimatedNumber value={viewedPortfolio.selected_count} />
                  </p>
                  <p className="font-mono text-[11px] text-emerald-300">
                    Utilized {viewedPortfolio.budget_utilization_pct}%
                  </p>
                </div>

                <div>
                  <span className="text-[11px] text-slate-400">Total Spend</span>
                  <p className="mt-1 font-mono text-xl font-bold text-emerald-300 tabular-nums">
                    {formatINR(viewedPortfolio.total_spend_inr)}
                  </p>
                  <p className="font-mono text-[11px] text-slate-300">
                    Left: {formatINR(viewedPortfolio.remaining_budget_inr)}
                  </p>
                </div>

                <div>
                  <span className="text-[11px] text-slate-400">Est. Likes</span>
                  <p className="mt-1 font-mono text-xl font-bold text-cyan-300 tabular-nums">
                    {viewedPortfolio.aggregated_predicted_likes?.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] text-slate-400">Aggregated ML</p>
                </div>

                <div>
                  <span className="text-[11px] text-slate-400">Est. Comments</span>
                  <p className="mt-1 font-mono text-xl font-bold text-violet-300 tabular-nums">
                    {viewedPortfolio.aggregated_predicted_comments?.toLocaleString('en-IN')}
                  </p>
                  <p className="font-mono text-[11px] text-slate-400">
                    {viewedPortfolio.engagement_per_1k_inr} / ₹1K
                  </p>
                </div>
              </div>

              {/* Colorful Donut + Scatter */}
              <BudgetAllocationCharts
                selectedCreators={viewedPortfolio.selected_creators || []}
                totalSpendInr={viewedPortfolio.total_spend_inr}
                remainingBudgetInr={viewedPortfolio.remaining_budget_inr}
              />

              <PortfolioScatterChart
                candidates={candidates}
                selectedCreators={viewedPortfolio.selected_creators || []}
                totalBudgetInr={Number(totalBudgetInr)}
              />

              {/* Selected Creators Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <caption className="sr-only">Selected creators and ML predictions for {viewedPortfolio.portfolio_name}</caption>
                  <thead className="border-b border-[#E4DDF4] text-[11px] font-semibold uppercase text-slate-500">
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
                    {viewedPortfolio.selected_creators?.map((c) => (
                      <tr key={c.name}>
                        <td className="py-2.5 pr-3 font-semibold text-[#100D24]">{c.name}</td>
                        <td className="py-2.5 pr-3 text-slate-700">{c.tier}</td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums">
                          {c.user_followers?.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 pr-3 font-mono font-semibold text-emerald-800 tabular-nums">
                          {formatINR(c.cost_inr)}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-cyan-800 tabular-nums">{c.predicted_likes}</td>
                        <td className="py-2.5 pr-3 font-mono text-violet-800 tabular-nums">{c.predicted_comments}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-[#E4DDF4] bg-[#F7F5FC] p-3.5 text-[11px] text-slate-600">
                <p>
                  <strong>{result.solver}:</strong> Evaluated{' '}
                  <span className="font-mono font-semibold text-[#100D24]">
                    {result.constraints?.feasible_portfolios_evaluated}
                  </span>{' '}
                  feasible combinations. {result.disclaimer}
                </p>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
