import { useEffect, useRef, useState } from 'react'
import {
  analyzeContentResonance,
  getSyntheticDemoCandidates,
  optimizePortfolio,
  predictEngagement,
} from '../utils/api'
import {
  CATEGORY_OPTIONS,
  formatINR,
  OBJECTIVE_OPTIONS,
} from '../utils/storage'
import { ArrowRightIcon, SparklesIcon, StudioIcon } from './Icons'
import FollowerSensitivityChart from './charts/FollowerSensitivityChart'

const SENSITIVITY_TIERS = [
  { label: '5K', followers: 5000 },
  { label: '25K', followers: 25000 },
  { label: '100K', followers: 100000 },
  { label: '250K', followers: 250000 },
  { label: '500K', followers: 500000 },
]

function makeInitialScenario(label, activeCampaign, variant = 'A') {
  const baseBudget = Number(activeCampaign?.budgetInr) || 400000
  const baseFollowers =
    activeCampaign?.influencerFollowers !== undefined &&
    activeCampaign?.influencerFollowers !== ''
      ? Number(activeCampaign.influencerFollowers)
      : 25000

  return {
    label,
    category: activeCampaign?.category || 'D2C Skincare & Beauty',
    objective:
      variant === 'A'
        ? activeCampaign?.objective || 'Engagement'
        : activeCampaign?.objective === 'Conversions'
          ? 'Awareness'
          : 'Conversions',
    budgetInr: String(variant === 'A' ? baseBudget : Math.round(baseBudget * 1.25)),
    followers: String(variant === 'A' ? baseFollowers : Math.min(500000, baseFollowers * 2)),
    sponsored: activeCampaign?.sponsored === 0 ? 0 : 1,
    description:
      activeCampaign?.description ||
      'Dermatologist-tested daily serum with clinical glow proof and creator wear-test storytelling.',
    targetAudience:
      activeCampaign?.targetAudience || 'Urban shoppers aged 22-34 across Metro & Tier-1 India',
  }
}

export default function WhatIfStudioView({
  activeCampaign = null,
  onApplyScenarioToBuilder,
}) {
  const [scenarioA, setScenarioA] = useState(() =>
    makeInitialScenario('Scenario A (Baseline)', activeCampaign, 'A')
  )
  const [scenarioB, setScenarioB] = useState(() =>
    makeInitialScenario('Scenario B (Alternative)', activeCampaign, 'B')
  )

  const [resA, setResA] = useState({ ml: null, content: null, portfolio: null, loading: false, error: '' })
  const [resB, setResB] = useState({ ml: null, content: null, portfolio: null, loading: false, error: '' })

  const [demoCandidates, setDemoCandidates] = useState(null)
  const [includePortfolio, setIncludePortfolio] = useState(false)

  const [curveSponsored, setCurveSponsored] = useState(1)
  const [curveCache, setCurveCache] = useState({})
  const [curveLoading, setCurveLoading] = useState(false)
  const [curveError, setCurveError] = useState('')

  const seqRef = useRef({ A: 0, B: 0 })

  async function evaluateScenario(key, scenario, withPortfolio) {
    const seq = ++seqRef.current[key]
    const setRes = key === 'A' ? setResA : setResB
    setRes((prev) => ({ ...prev, loading: true, error: '' }))

    const followersNum = Number(scenario.followers)
    const budgetNum = Number(scenario.budgetInr)

    if (!Number.isInteger(followersNum) || followersNum < 0) {
      setRes({ ml: null, content: null, portfolio: null, loading: false, error: 'Followers must be an integer ≥ 0.' })
      return
    }
    if (!Number.isFinite(budgetNum) || budgetNum <= 0) {
      setRes({ ml: null, content: null, portfolio: null, loading: false, error: 'Budget must be > ₹0.' })
      return
    }

    try {
      let pool = demoCandidates
      if (withPortfolio && !pool) {
        const fetched = await getSyntheticDemoCandidates()
        pool = fetched.candidates || []
        setDemoCandidates(pool)
      }

      const tasks = [
        predictEngagement({ userFollowers: followersNum, sponsored: scenario.sponsored }),
        scenario.description.trim().length >= 5
          ? analyzeContentResonance({
              category: scenario.category,
              objective: scenario.objective,
              productDescription: scenario.description,
              targetAudience: scenario.targetAudience,
            })
          : Promise.resolve(null),
      ]

      if (withPortfolio && pool?.length) {
        tasks.push(
          optimizePortfolio({
            total_budget_inr: budgetNum,
            objective: scenario.objective,
            candidates: pool,
            min_creators: 2,
            max_creators: 5,
            model_version: 'v2',
            is_synthetic_demo: true,
          })
        )
      } else {
        tasks.push(Promise.resolve(null))
      }

      const [ml, content, portfolio] = await Promise.all(tasks)
      if (seq !== seqRef.current[key]) return

      setRes({ ml, content, portfolio, loading: false, error: '' })
    } catch (err) {
      if (seq !== seqRef.current[key]) return
      setRes((prev) => ({
        ...prev,
        loading: false,
        error: err instanceof Error ? err.message : 'Scenario simulation failed.',
      }))
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      evaluateScenario('A', scenarioA, includePortfolio)
    }, 450)
    return () => clearTimeout(timer)
  }, [scenarioA, includePortfolio])

  useEffect(() => {
    const timer = setTimeout(() => {
      evaluateScenario('B', scenarioB, includePortfolio)
    }, 450)
    return () => clearTimeout(timer)
  }, [scenarioB, includePortfolio])

  async function handleComputeSensitivityCurve(sponsoredFlag) {
    setCurveSponsored(sponsoredFlag)
    if (curveCache[sponsoredFlag]) return

    setCurveLoading(true)
    setCurveError('')
    try {
      const results = await Promise.all(
        SENSITIVITY_TIERS.map(async (tier) => {
          const pred = await predictEngagement({
            userFollowers: tier.followers,
            sponsored: sponsoredFlag,
          })
          return {
            label: tier.label,
            followers: tier.followers,
            predicted_likes: pred.predicted_likes,
            predicted_comments: pred.predicted_comments,
          }
        })
      )
      setCurveCache((prev) => ({ ...prev, [sponsoredFlag]: results }))
    } catch (err) {
      setCurveError(err instanceof Error ? err.message : 'Failed to compute follower curve.')
    } finally {
      setCurveLoading(false)
    }
  }

  const renderScenarioCard = (key, scenario, setScenario, result) => {
    const prefix = `whatif-${key}`
    const isA = key === 'A'
    const theme = isA
      ? {
          border: 'border-t-4 border-t-cyan-500',
          badge: 'bg-cyan-600 text-white',
          slider: 'sw-range-cyan',
          metricBox: 'border-cyan-200 bg-cyan-50/60',
          cta: 'bg-cyan-700 hover:bg-cyan-800 text-white',
        }
      : {
          border: 'border-t-4 border-t-violet-600',
          badge: 'bg-violet-600 text-white',
          slider: 'sw-range',
          metricBox: 'border-violet-200 bg-violet-50/60',
          cta: 'bg-violet-700 hover:bg-violet-800 text-white',
        }

    const budgetSliderVal = Math.min(2000000, Math.max(50000, Number(scenario.budgetInr) || 50000))
    const followerSliderVal = Math.min(500000, Math.max(1000, Number(scenario.followers) || 1000))

    return (
      <section className={`sw-panel flex flex-col justify-between space-y-4 p-5 ${theme.border}`}>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-violet-100 pb-3">
            <div className="flex items-center gap-2">
              <span className={`inline-flex h-6 w-6 items-center justify-center rounded-md font-mono text-xs font-bold ${theme.badge}`}>
                {key}
              </span>
              <h2 className="text-sm font-bold text-[#100D24]">{scenario.label}</h2>
            </div>
            <span className="font-mono text-[11px] text-slate-500">
              {result.loading ? 'Simulating…' : 'Ephemeral Track'}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${prefix}-category`} className="block text-xs font-semibold text-slate-800">
                Category
              </label>
              <select
                id={`${prefix}-category`}
                value={scenario.category}
                onChange={(e) => setScenario((p) => ({ ...p, category: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={`${prefix}-objective`} className="block text-xs font-semibold text-slate-800">
                Objective
              </label>
              <select
                id={`${prefix}-objective`}
                value={scenario.objective}
                onChange={(e) => setScenario((p) => ({ ...p, objective: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              >
                {OBJECTIVE_OPTIONS.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Interactive Budget Slider + Input */}
          <div className="rounded-xl border border-[#E4DDF4] bg-[#F7F5FC] p-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={`${prefix}-budget`} className="text-xs font-semibold text-[#100D24]">
                Budget (INR)
              </label>
              <input
                id={`${prefix}-budget`}
                type="number"
                min="5000"
                step="10000"
                value={scenario.budgetInr}
                onChange={(e) => setScenario((p) => ({ ...p, budgetInr: e.target.value }))}
                className="w-28 rounded border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs font-semibold tabular-nums"
              />
            </div>
            <label htmlFor={`${prefix}-budget-slider`} className="sr-only">
              Adjust {scenario.label} budget slider
            </label>
            <input
              id={`${prefix}-budget-slider`}
              type="range"
              min="50000"
              max="2000000"
              step="25000"
              value={budgetSliderVal}
              onChange={(e) => setScenario((p) => ({ ...p, budgetInr: e.target.value }))}
              className={`mt-2 w-full cursor-pointer ${theme.slider}`}
            />
          </div>

          {/* Interactive Followers Slider + Input */}
          <div className="rounded-xl border border-[#E4DDF4] bg-[#F7F5FC] p-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={`${prefix}-followers`} className="text-xs font-semibold text-[#100D24]">
                Creator Followers
              </label>
              <input
                id={`${prefix}-followers`}
                type="number"
                min="0"
                step="1000"
                value={scenario.followers}
                onChange={(e) => setScenario((p) => ({ ...p, followers: e.target.value }))}
                className="w-28 rounded border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs font-semibold tabular-nums"
              />
            </div>
            <label htmlFor={`${prefix}-followers-slider`} className="sr-only">
              Adjust {scenario.label} creator followers slider
            </label>
            <input
              id={`${prefix}-followers-slider`}
              type="range"
              min="1000"
              max="500000"
              step="5000"
              value={followerSliderVal}
              onChange={(e) => setScenario((p) => ({ ...p, followers: e.target.value }))}
              className={`mt-2 w-full cursor-pointer ${theme.slider}`}
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-800">Post Sponsorship</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {[
                { val: 1, label: 'Sponsored (1)' },
                { val: 0, label: 'Unsponsored (0)' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  aria-pressed={scenario.sponsored === opt.val}
                  onClick={() => setScenario((p) => ({ ...p, sponsored: opt.val }))}
                  className={`min-h-[36px] cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    scenario.sponsored === opt.val
                      ? isA
                        ? 'border-cyan-600 bg-cyan-50 text-cyan-950'
                        : 'border-violet-600 bg-violet-50 text-violet-950'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor={`${prefix}-desc`} className="block text-xs font-semibold text-slate-800">
              Brief Hook / Messaging
            </label>
            <textarea
              id={`${prefix}-desc`}
              rows={2}
              value={scenario.description}
              onChange={(e) => setScenario((p) => ({ ...p, description: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900"
            />
          </div>

          {result.error && (
            <div role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-900">
              {result.error}
            </div>
          )}

          {/* Scenario Outputs */}
          <div className={`grid grid-cols-2 gap-2.5 rounded-xl border p-3.5 ${theme.metricBox}`}>
            <div>
              <span className="text-[11px] font-medium text-slate-600">ML Likes / Comments</span>
              <p className="mt-1 font-mono text-sm font-bold text-[#100D24] tabular-nums">
                {result.ml
                  ? `${result.ml.predicted_likes.toLocaleString('en-IN')} / ${result.ml.predicted_comments.toLocaleString('en-IN')}`
                  : '—'}
              </p>
            </div>
            <div>
              <span className="text-[11px] font-medium text-slate-600">InfluEmo Resonance</span>
              <p className="mt-1 font-mono text-sm font-bold text-violet-800 tabular-nums">
                {result.content
                  ? `${result.content.resonance_score} / 100 (${result.content.matched_influemo_domain})`
                  : '—'}
              </p>
            </div>
            {includePortfolio && (
              <div className="col-span-2 border-t border-slate-200/80 pt-2">
                <span className="text-[11px] font-medium text-amber-900">
                  Synthetic Demo Portfolio Fit ({formatINR(scenario.budgetInr)})
                </span>
                <p className="mt-0.5 font-mono text-xs font-semibold text-[#100D24] tabular-nums">
                  {result.portfolio?.primary_portfolio
                    ? `${result.portfolio.primary_portfolio.selected_count} creators · ${formatINR(result.portfolio.primary_portfolio.total_spend_inr)} spent · ${result.portfolio.primary_portfolio.aggregated_predicted_likes} est. likes`
                    : 'No feasible synthetic combination under current constraints'}
                </p>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onApplyScenarioToBuilder?.(scenario)}
          className={`inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${theme.cta}`}
        >
          <span>Apply Scenario {key} to Campaign Builder</span>
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </button>
      </section>
    )
  }

  const likesDelta =
    resA.ml && resB.ml ? resB.ml.predicted_likes - resA.ml.predicted_likes : null
  const resDelta =
    resA.content && resB.content
      ? Number((resB.content.resonance_score - resA.content.resonance_score).toFixed(1))
      : null

  return (
    <div className="sw-enter mx-auto max-w-6xl space-y-6">
      {/* Dark Dual-Track Header */}
      <section className="sw-dark-hero p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <StudioIcon className="h-4 w-4 text-cyan-300" />
              <span className="font-mono text-[11px] font-semibold text-cyan-300">
                DUAL-TRACK SANDBOX · EPHEMERAL MODE
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
              What-if Campaign Studio
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-300">
              Experiment with sliders and messaging across Scenario A (Cyan) and Scenario B (Violet). Nothing persists to Neon until you explicitly apply a winning scenario to Campaign Builder.
            </p>
          </div>

          <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-200">
            <input
              type="checkbox"
              checked={includePortfolio}
              onChange={(e) => setIncludePortfolio(e.target.checked)}
              className="h-4 w-4 rounded border-amber-300"
            />
            <span>Compare Synthetic Demo Portfolio</span>
          </label>
        </div>

        {(likesDelta !== null || resDelta !== null) && (
          <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-[#2E2554] bg-[#100D24]/90 px-4 py-2.5 text-xs">
            <span className="font-semibold text-slate-200">Scenario B vs. A Delta:</span>
            {likesDelta !== null && (
              <span className="font-mono font-semibold text-cyan-300 tabular-nums">
                ML Likes: {likesDelta >= 0 ? '+' : ''}{likesDelta.toLocaleString('en-IN')}
              </span>
            )}
            {resDelta !== null && (
              <span className="font-mono font-semibold text-violet-300 tabular-nums">
                InfluEmo Resonance: {resDelta >= 0 ? '+' : ''}{resDelta}
              </span>
            )}
            <span className="text-slate-400">
              (Unsaved sandbox — apply winning track when ready)
            </span>
          </div>
        )}
      </section>

      {/* Side-by-Side Scenarios */}
      <div className="grid gap-6 lg:grid-cols-2">
        {renderScenarioCard('A', scenarioA, setScenarioA, resA)}
        {renderScenarioCard('B', scenarioB, setScenarioB, resB)}
      </div>

      {/* Follower Sensitivity Curve */}
      <section className="sw-panel space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#100D24]">
              Follower Tier Sensitivity Curve
            </h2>
            <p className="text-xs text-slate-600">
              Query live Zenodo V2 ML predictions across 5K to 500K followers on demand.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={curveLoading}
              onClick={() => handleComputeSensitivityCurve(1)}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                curveCache[1] && curveSponsored === 1
                  ? 'bg-cyan-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-800 hover:bg-[#F7F5FC]'
              }`}
            >
              <SparklesIcon className="h-3.5 w-3.5" />
              <span>{curveLoading && curveSponsored === 1 ? 'Computing…' : 'Plot Sponsored Curve'}</span>
            </button>
            <button
              type="button"
              disabled={curveLoading}
              onClick={() => handleComputeSensitivityCurve(0)}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                curveCache[0] && curveSponsored === 0
                  ? 'bg-violet-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-800 hover:bg-[#F7F5FC]'
              }`}
            >
              <span>{curveLoading && curveSponsored === 0 ? 'Computing…' : 'Plot Unsponsored Curve'}</span>
            </button>
          </div>
        </div>

        {curveError && (
          <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {curveError}
          </div>
        )}

        {curveCache[curveSponsored] ? (
          <FollowerSensitivityChart
            points={curveCache[curveSponsored]}
            sponsored={curveSponsored}
          />
        ) : (
          <div className="rounded-xl border border-dashed border-violet-300 bg-[#F7F5FC] p-6 text-center text-xs text-slate-600">
            Click <strong>Plot Sponsored Curve</strong> or <strong>Plot Unsponsored Curve</strong> to generate a live sensitivity curve from <code className="font-mono">POST /api/ml/predict</code>.
          </div>
        )}
      </section>
    </div>
  )
}
