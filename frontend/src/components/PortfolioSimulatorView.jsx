import { useState } from 'react'
import { getSyntheticDemoCandidates, optimizePortfolio } from '../utils/api'
import { OBJECTIVE_OPTIONS, formatINR } from '../utils/storage'
import { ArrowRightIcon, SparklesIcon } from './Icons'

const TIER_OPTIONS = [
  { value: 'Nano', label: 'Nano (<10K)' },
  { value: 'Micro', label: 'Micro (10K-100K)' },
  { value: 'Mid-tier', label: 'Mid-tier (100K-500K)' },
  { value: 'Macro', label: 'Macro (500K+)' },
]

export default function PortfolioSimulatorView({
  activeCampaign,
  attachedPortfolio,
  onAttachPortfolioToCouncil,
}) {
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
      setError('Followers must be a whole integer >= 0.')
      return
    }
    if (!Number.isFinite(cost) || cost <= 0) {
      setError('Creator cost (INR) must be greater than 0.')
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Optimization failed.')
    } finally {
      setOptimizing(false)
    }
  }

  const primary = result?.primary_portfolio || null

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <SparklesIcon className="h-3.5 w-3.5" />
              <span>Phase 4 · Exact 0-1 Branch-and-Bound Portfolio Engine</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              Creator Portfolio Simulator
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Enter real creator fee quotes (or load clearly labeled synthetic demo presets) and
              find the mathematically optimal creator combination under strict budget and tier rules.
            </p>
          </div>
          {activeCampaign && (
            <button
              type="button"
              onClick={() => {
                setTotalBudgetInr(String(activeCampaign.budgetInr || 300000))
                setObjective(activeCampaign.objective || 'Engagement')
              }}
              className="cursor-pointer self-start rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Sync Budget ({formatINR(activeCampaign.budgetInr)})
            </button>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Constraints + Candidate Pool */}
        <section className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">
            1. Budget &amp; Selection Constraints
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Total Budget (INR)
              </label>
              <input
                type="number"
                value={totalBudgetInr}
                onChange={(e) => setTotalBudgetInr(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Objective
              </label>
              <select
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {OBJECTIVE_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Min Creators
              </label>
              <input
                type="number"
                min={1}
                max={24}
                value={minCreators}
                onChange={(e) => setMinCreators(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Max Creators
              </label>
              <input
                type="number"
                min={1}
                max={24}
                value={maxCreators}
                onChange={(e) => setMaxCreators(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              ML Scoring Engine
            </label>
            <select
              value={modelVersion}
              onChange={(e) => setModelVersion(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="v2">V2 (Regularized Log-Target HGB — Recommended)</option>
              <option value="v1">V1 (Original Baseline HGB)</option>
            </select>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700">
              Optional Required Tiers
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {TIER_OPTIONS.map((tier) => (
                <button
                  key={tier.value}
                  type="button"
                  onClick={() => toggleTier(tier.value)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    requiredTiers.includes(tier.value)
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          </div>

          <hr className="border-slate-100" />

          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              2. Candidate Pool ({candidates.length})
            </h2>
            <button
              type="button"
              onClick={handleLoadSyntheticDemo}
              disabled={loadingDemo}
              className="cursor-pointer rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
            >
              {loadingDemo ? 'Loading...' : 'Load Synthetic Demo Pool'}
            </button>
          </div>

          {isSyntheticDemo && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] font-medium text-amber-900">
              Synthetic Demonstration Mode: these sample creator fees are placeholders, not real
              market quotes.
            </div>
          )}

          <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {candidates.map((cand, idx) => (
              <div
                key={`${cand.name}-${idx}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-800">{cand.name}</p>
                  <p className="text-slate-500">
                    {Number(cand.user_followers).toLocaleString('en-IN')} followers ·{' '}
                    {formatINR(cand.cost_inr)} ·{' '}
                    {cand.sponsored === 1 ? 'Sponsored' : 'Unsponsored'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveCandidate(idx)}
                  className="cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddCandidate} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <span className="text-[11px] font-semibold text-slate-600 uppercase">
              Add Custom Creator Candidate
            </span>
            <input
              type="text"
              placeholder="Creator name / handle"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                placeholder="Followers"
                value={newFollowers}
                onChange={(e) => setNewFollowers(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="number"
                placeholder="Fee INR"
                value={newCost}
                onChange={(e) => setNewCost(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
              <select
                value={newSponsored}
                onChange={(e) => setNewSponsored(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
              >
                <option value={1}>Sponsored</option>
                <option value={0}>Organic</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full cursor-pointer rounded-lg border border-slate-300 bg-white py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              + Add Creator Quote
            </button>
          </form>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleOptimize}
            disabled={optimizing}
            className="w-full cursor-pointer rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {optimizing ? 'Solving Exact Branch-and-Bound...' : 'Optimize Creator Portfolio'}
          </button>
        </section>

        {/* Right: Results */}
        <section className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-7">
          {!primary ? (
            <div className="flex h-full min-h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center">
              <p className="text-sm font-semibold text-slate-800">
                Ready to solve your creator allocation
              </p>
              <p className="mt-1.5 max-w-md text-xs text-slate-500">
                Configure budget, constraints, and candidate quotes on the left, then click{' '}
                <strong>Optimize Creator Portfolio</strong> to inspect exact allocations,
                alternatives, and trade-offs.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                      {primary.portfolio_name}
                    </h2>
                    {result.is_synthetic_demo && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                        Synthetic Demo Pricing
                      </span>
                    )}
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                      {result.model_version_used}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{primary.rationale}</p>
                </div>

                {onAttachPortfolioToCouncil && (
                  <button
                    type="button"
                    onClick={() => onAttachPortfolioToCouncil(result)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-600"
                  >
                    <span>Send Portfolio to AI Decision Council</span>
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase">
                    Selected Creators
                  </span>
                  <p className="mt-1 text-xl font-bold text-slate-900">
                    {primary.selected_count}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Utilized {primary.budget_utilization_pct}%
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase">
                    Total Spend
                  </span>
                  <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                    {formatINR(primary.total_spend_inr)}
                  </p>
                  <p className="text-[11px] text-emerald-700">
                    Left: {formatINR(primary.remaining_budget_inr)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase">
                    Est. Single-Post Likes
                  </span>
                  <p className="mt-1 text-xl font-bold text-indigo-700 tabular-nums">
                    {primary.aggregated_predicted_likes?.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] text-slate-500">Aggregated ML estimate</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase">
                    Est. Comments
                  </span>
                  <p className="mt-1 text-xl font-bold text-indigo-700 tabular-nums">
                    {primary.aggregated_predicted_comments?.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {primary.engagement_per_1k_inr} / ₹1K
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500 uppercase">
                    <tr>
                      <th className="py-2 pr-3">Creator</th>
                      <th className="py-2 pr-3">Tier</th>
                      <th className="py-2 pr-3">Followers</th>
                      <th className="py-2 pr-3">Fee (INR)</th>
                      <th className="py-2 pr-3">ML Likes</th>
                      <th className="py-2 pr-3">ML Comments</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {primary.selected_creators?.map((c) => (
                      <tr key={c.name}>
                        <td className="py-2.5 pr-3 font-semibold text-slate-800">{c.name}</td>
                        <td className="py-2.5 pr-3 text-slate-600">{c.tier}</td>
                        <td className="py-2.5 pr-3 tabular-nums">
                          {c.user_followers?.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 pr-3 font-medium tabular-nums">
                          {formatINR(c.cost_inr)}
                        </td>
                        <td className="py-2.5 pr-3 tabular-nums">{c.predicted_likes}</td>
                        <td className="py-2.5 pr-3 tabular-nums">{c.predicted_comments}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {result.alternative_portfolios?.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold tracking-wider text-slate-600 uppercase">
                    Alternative Portfolios &amp; Trade-Offs
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {result.alternative_portfolios.map((alt) => (
                      <div
                        key={alt.portfolio_name}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs"
                      >
                        <p className="font-bold text-slate-900">{alt.portfolio_name}</p>
                        <p className="mt-1 text-slate-600">{alt.rationale}</p>
                        <p className="mt-2 font-semibold text-slate-800 tabular-nums">
                          {alt.selected_count} creators · {formatINR(alt.total_spend_inr)} ·{' '}
                          {alt.aggregated_predicted_likes} likes /{' '}
                          {alt.aggregated_predicted_comments} comments
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-[11px] text-slate-600">
                <p>
                  <strong>{result.solver}:</strong> Evaluated{' '}
                  {result.constraints?.feasible_portfolios_evaluated} feasible combinations.{' '}
                  {result.disclaimer}
                </p>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
