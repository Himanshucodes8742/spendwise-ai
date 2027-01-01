import { useEffect, useId, useState } from 'react'
import { analyzeContentResonance, getIntelligenceOverview } from '../utils/api'
import { CATEGORY_OPTIONS, OBJECTIVE_OPTIONS } from '../utils/storage'
import AnimatedNumber from './AnimatedNumber'
import { SparklesIcon } from './Icons'
import ModelEvaluationChart from './charts/ModelEvaluationChart'
import PlutchikRadarChart from './charts/PlutchikRadarChart'

function ResonanceArcGauge({ score = null }) {
  const radius = 52
  const circumference = Math.PI * radius // Half-circle gauge
  const pct = score !== null ? Math.max(0, Math.min(100, Number(score))) : 0
  const dash = (pct / 100) * circumference

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 140 84" className="h-28 w-44" aria-hidden="true">
        <defs>
          <linearGradient id="swResGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="55%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>
        </defs>
        <path
          d="M 18 72 A 52 52 0 0 1 122 72"
          fill="none"
          stroke="#2E2554"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {score !== null && (
          <path
            d="M 18 72 A 52 52 0 0 1 122 72"
            fill="none"
            stroke="url(#swResGrad)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference}`}
          />
        )}
        <text
          x="70"
          y="63"
          textAnchor="middle"
          className="fill-white font-mono text-[22px] font-bold"
        >
          {score !== null ? Number(score).toFixed(1) : '—'}
        </text>
        <text x="70" y="78" textAnchor="middle" className="fill-slate-400 font-mono text-[9px]">
          / 100 RESONANCE
        </text>
      </svg>
    </div>
  )
}

function getTopEmotion(dist = {}) {
  let best = ['—', 0]
  for (const [k, v] of Object.entries(dist)) {
    if (Number(v) > best[1]) best = [k, Number(v)]
  }
  return best
}

export default function ContentIntelligenceView({
  activeCampaign,
  sharedOverview = null,
  sharedOverviewLoading = false,
  sharedOverviewError = '',
  onRetryOverview,
}) {
  const formIds = {
    category: useId(),
    objective: useId(),
    desc: useId(),
    audience: useId(),
  }

  const [localOverview, setLocalOverview] = useState(sharedOverview)
  const [localLoading, setLocalLoading] = useState(!sharedOverview && sharedOverviewLoading)
  const [localError, setLocalError] = useState(sharedOverviewError)
  const [selectedDomain, setSelectedDomain] = useState('Fashion')

  const [category, setCategory] = useState(
    activeCampaign?.category || 'D2C Skincare & Beauty'
  )
  const [objective, setObjective] = useState(
    activeCampaign?.objective || 'Conversions'
  )
  const [productDescription, setProductDescription] = useState(
    activeCampaign?.description ||
      'Dermatologist tested vitamin C serum with honest clinical glow proof for daily morning routines.'
  )
  const [targetAudience, setTargetAudience] = useState(
    activeCampaign?.targetAudience || 'Urban skincare shoppers aged 22-35'
  )
  const [instructions, setInstructions] = useState(activeCampaign?.instructions || '')

  const [resonance, setResonance] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [analyzeError, setAnalyzeError] = useState('')

  useEffect(() => {
    if (sharedOverview) {
      setLocalOverview(sharedOverview)
      setLocalLoading(false)
      setLocalError('')
      const domains = Object.keys(sharedOverview?.influemo_profiles?.categories || {})
      if (domains.length > 0 && !domains.includes(selectedDomain)) {
        setSelectedDomain(domains[0])
      }
      return
    }
    if (sharedOverviewLoading || sharedOverviewError) {
      setLocalLoading(sharedOverviewLoading)
      setLocalError(sharedOverviewError)
      return
    }
    let cancelled = false
    setLocalLoading(true)
    getIntelligenceOverview()
      .then((data) => {
        if (cancelled) return
        setLocalOverview(data)
        const domains = Object.keys(data?.influemo_profiles?.categories || {})
        if (domains.length > 0 && !domains.includes(selectedDomain)) {
          setSelectedDomain(domains[0])
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLocalError(
            err instanceof Error ? err.message : 'Failed to load benchmark profiles.'
          )
        }
      })
      .finally(() => {
        if (!cancelled) setLocalLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [sharedOverview, sharedOverviewError, sharedOverviewLoading])

  function handleSyncFromActiveCampaign() {
    if (!activeCampaign) return
    setCategory(activeCampaign.category || 'General')
    setObjective(activeCampaign.objective || 'Engagement')
    setProductDescription(activeCampaign.description || '')
    setTargetAudience(activeCampaign.targetAudience || '')
    setInstructions(activeCampaign.instructions || '')
    setAnalyzeError('')
  }

  async function handleRunResonance(e) {
    e?.preventDefault()
    if (!productDescription || productDescription.trim().length < 5) {
      setAnalyzeError('Enter at least 5 characters in the product brief before scoring.')
      return
    }
    setAnalyzing(true)
    setAnalyzeError('')
    try {
      const result = await analyzeContentResonance({
        category,
        objective,
        productDescription,
        targetAudience,
        instructions,
      })
      setResonance(result)
      if (result.matched_influemo_domain) {
        setSelectedDomain(result.matched_influemo_domain)
      }
    } catch (err) {
      setAnalyzeError(
        err instanceof Error ? err.message : 'Content resonance check failed.'
      )
    } finally {
      setAnalyzing(false)
    }
  }

  const overview = sharedOverview || localOverview
  const domainCategories = overview?.influemo_profiles?.categories || {}
  const activeDomainProfile = domainCategories[selectedDomain] || null
  const mlEval = overview?.ml_evaluation || null

  const posPct = activeDomainProfile ? activeDomainProfile.sentiment?.positive * 100 : 0
  const negPct = activeDomainProfile ? activeDomainProfile.sentiment?.negative * 100 : 0
  const neuPct = activeDomainProfile ? activeDomainProfile.sentiment?.neutral * 100 : 0
  const entropyBits = Number(activeDomainProfile?.emotional_entropy_bits || 0)

  return (
    <div className="sw-enter mx-auto max-w-6xl space-y-6">
      {/* Dark Observatory Header */}
      <section className="sw-dark-hero p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-violet-500/25 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-violet-200 ring-1 ring-violet-400/40">
                EMOTION OBSERVATORY
              </span>
              <span className="font-mono text-[11px] text-cyan-300">
                1,859,046 InfluEmo tokens · 57,840 Zenodo posts
              </span>
            </div>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-white">
              Content &amp; Emotion Intelligence
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-300">
              Analyze Plutchik 8-emotion distributions, lexical entropy, sentiment polarity, and Zenodo V1 vs. V2 engagement validation.
            </p>
          </div>
          {activeCampaign && (
            <button
              type="button"
              onClick={handleSyncFromActiveCampaign}
              className="min-h-[38px] cursor-pointer self-start rounded-lg border border-cyan-400/45 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
            >
              Load Active Brief: {activeCampaign.name}
            </button>
          )}
        </div>
      </section>

      {/* Split Brief Scorer (Light Form 7 + Dark Resonance Gauge Stage 5) */}
      <section className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleRunResonance} className="sw-panel space-y-4 p-6 lg:col-span-7">
          <div>
            <h2 className="text-base font-bold text-[#100D24]">
              Campaign Brief Emotion &amp; Resonance Scorer
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Scores your messaging copy against the closest InfluEmo domain and selected campaign objective.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={formIds.category} className="block text-xs font-semibold text-slate-800">
                Brand / Product Category
              </label>
              <select
                id={formIds.category}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={formIds.objective} className="block text-xs font-semibold text-slate-800">
                Campaign Objective
              </label>
              <select
                id={formIds.objective}
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900"
              >
                {OBJECTIVE_OPTIONS.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor={formIds.desc} className="block text-xs font-semibold text-slate-800">
              Product Description &amp; Creator Messaging Hook
            </label>
            <textarea
              id={formIds.desc}
              rows={3}
              value={productDescription}
              onChange={(e) => setProductDescription(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
              placeholder="Describe the product value, proof points, and creator tone…"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <label htmlFor={formIds.audience} className="block text-xs font-semibold text-slate-800">
                Target Audience
              </label>
              <input
                id={formIds.audience}
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
              />
            </div>

            <div className="flex items-end sm:col-span-5">
              <button
                type="submit"
                disabled={analyzing}
                className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-600 px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <SparklesIcon className="h-4 w-4" />
                <span>{analyzing ? 'Scoring…' : 'Score Resonance'}</span>
              </button>
            </div>
          </div>

          {analyzeError && (
            <div role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-900">
              {analyzeError}
            </div>
          )}
        </form>

        {/* Dark Resonance Telemetry Dial Stage */}
        <div className="sw-dark-card flex flex-col justify-between p-6 lg:col-span-5" aria-live="polite">
          <div className="flex items-center justify-between border-b border-[#2E2554] pb-3">
            <span className="font-mono text-[11px] font-semibold text-violet-300">
              BRIEF RESONANCE TELEMETRY
            </span>
            <span className="rounded border border-[#2E2554] bg-[#100D24] px-2 py-0.5 font-mono text-[10px] text-cyan-300">
              {resonance ? resonance.matched_influemo_domain : 'Standby'}
            </span>
          </div>

          <div className="my-3">
            <ResonanceArcGauge score={resonance ? resonance.resonance_score : null} />
          </div>

          <div className="space-y-2.5 text-xs">
            {[
              {
                label: 'Objective Fit',
                val: resonance?.sub_scores?.objective_alignment,
                bar: 'bg-cyan-400',
              },
              {
                label: 'Domain Tone Similarity',
                val: resonance?.sub_scores?.domain_tone_similarity,
                bar: 'bg-violet-400',
              },
              {
                label: 'Sentiment Balance',
                val: resonance?.sub_scores?.sentiment_balance,
                bar: 'bg-emerald-400',
              },
            ].map((m) => (
              <div key={m.label}>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">{m.label}</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {m.val !== undefined ? `${m.val}%` : '—'}
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#100D24]">
                  <div
                    className={`h-full rounded-full ${m.bar} transition-[width] duration-300`}
                    style={{ width: `${Math.min(100, Number(m.val) || 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {resonance?.signals?.length > 0 ? (
            <ul className="mt-4 space-y-1.5 rounded-xl border border-[#2E2554] bg-[#100D24] p-3 text-[11px] text-slate-200">
              {resonance.signals.map((sig, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" aria-hidden="true" />
                  <span>{sig}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-[11px] text-slate-400">
              Click <strong>Score Resonance</strong> to compute live Plutchik emotion alignment and explanatory signals.
            </p>
          )}
        </div>
      </section>

      {/* Distinct 4-Domain Comparison Strip */}
      {Object.keys(domainCategories).length > 0 && (
        <section aria-label="Four-domain InfluEmo comparison">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#100D24]">
              Four InfluEmo Research Domains (Select to Inspect Radar)
            </h2>
            <span className="font-mono text-[11px] text-slate-500">
              Plutchik 8-emotion corpus signatures
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(domainCategories).map(([domName, prof]) => {
              const isSelected = selectedDomain === domName
              const [topEmo, topShare] = getTopEmotion(prof.emotion_distribution)
              return (
                <button
                  key={domName}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedDomain(domName)}
                  className={`cursor-pointer rounded-xl border p-4 text-left transition-all ${
                    isSelected
                      ? 'border-violet-500 bg-[#1D1738] text-white shadow-lg shadow-violet-950/15'
                      : 'border-[#E4DDF4] bg-white text-[#100D24] hover:border-violet-400'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold">{domName}</span>
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold capitalize ${
                        isSelected
                          ? 'bg-cyan-400/20 text-cyan-300'
                          : 'bg-violet-50 text-violet-800'
                      }`}
                    >
                      {topEmo} {(topShare * 100).toFixed(0)}%
                    </span>
                  </div>
                  <p className={`mt-2 font-mono text-xs tabular-nums ${isSelected ? 'text-slate-200' : 'text-slate-600'}`}>
                    {prof.total_tokens?.toLocaleString('en-IN')} tokens
                  </p>
                  <p className={`mt-0.5 font-mono text-[11px] ${isSelected ? 'text-violet-300' : 'text-slate-500'}`}>
                    Entropy: {prof.emotional_entropy_bits} bits ({(prof.normalized_entropy * 100).toFixed(0)}%)
                  </p>
                </button>
              )
            })}
          </div>
        </section>
      )}

      {/* Large 8-Emotion Radar + Sentiment & Entropy Visualizations */}
      <section className="sw-panel space-y-5 p-6">
        {localLoading && (
          <div className="h-72 animate-pulse rounded-xl bg-violet-100/60" aria-busy="true" />
        )}
        {localError && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            <span>{localError}</span>
            {onRetryOverview && (
              <button
                type="button"
                onClick={onRetryOverview}
                className="cursor-pointer rounded border border-rose-300 bg-white px-2.5 py-1 font-semibold"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {activeDomainProfile && (
          <>
            <PlutchikRadarChart
              domainName={selectedDomain}
              domainDistribution={activeDomainProfile.emotion_distribution}
              briefDistribution={resonance?.brief_emotion_profile?.emotion_distribution || null}
            />

            {/* Sentiment Polarity Stacked Bar + Entropy Gauge */}
            <div className="grid gap-4 border-t border-violet-100 pt-5 md:grid-cols-2">
              <div className="sw-panel-muted p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#100D24]">
                    {selectedDomain} Corpus Sentiment Polarity
                  </span>
                  <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                    +{posPct.toFixed(1)}% / {neuPct.toFixed(1)}% / -{negPct.toFixed(1)}%
                  </span>
                </div>
                <div className="mt-2.5 flex h-3.5 w-full overflow-hidden rounded-full bg-white ring-1 ring-[#E4DDF4]" aria-hidden="true">
                  <div className="bg-emerald-500" style={{ width: `${posPct}%` }} />
                  <div className="bg-slate-300" style={{ width: `${neuPct}%` }} />
                  <div className="bg-rose-400" style={{ width: `${negPct}%` }} />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-4 text-[11px]">
                  <span className="flex items-center gap-1.5 font-medium text-emerald-800">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                    Positive {posPct.toFixed(2)}%
                  </span>
                  <span className="flex items-center gap-1.5 font-medium text-slate-600">
                    <span className="h-2 w-2 rounded-full bg-slate-400" aria-hidden="true" />
                    Neutral {neuPct.toFixed(1)}%
                  </span>
                  <span className="flex items-center gap-1.5 font-medium text-rose-800">
                    <span className="h-2 w-2 rounded-full bg-rose-400" aria-hidden="true" />
                    Negative {negPct.toFixed(2)}%
                  </span>
                </div>
              </div>

              <div className="sw-panel-muted p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#100D24]">
                    Shannon Emotional Entropy ({selectedDomain})
                  </span>
                  <span className="font-mono font-bold text-violet-800 tabular-nums">
                    <AnimatedNumber value={entropyBits} formatter={(v) => v.toFixed(3)} /> / 3.000 bits
                  </span>
                </div>
                <div className="mt-2.5 h-3.5 w-full overflow-hidden rounded-full bg-white ring-1 ring-[#E4DDF4]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-600 transition-[width] duration-300"
                    style={{ width: `${Math.min(100, (entropyBits / 3) * 100)}%` }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-slate-600">
                  Normalized dispersion:{' '}
                  <span className="font-mono font-semibold text-[#100D24]">
                    {activeDomainProfile.normalized_entropy}
                  </span>{' '}
                  (higher = broader emotional range across 8 Plutchik dimensions).
                </p>
              </div>
            </div>
          </>
        )}
      </section>

      {/* ML V1 vs V2 Validation Comparison */}
      {mlEval?.targets && (
        <section className="sw-panel space-y-4 p-6">
          <div>
            <h2 className="text-base font-bold text-[#100D24]">
              Zenodo Quantitative Engagement Benchmark (V1 Preserved vs. V2)
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {mlEval.split_strategy} · {mlEval.influemo_merge_decision?.reason}
            </p>
          </div>

          <ModelEvaluationChart mlEval={mlEval} />

          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
            <strong>Validation Disclosure:</strong>{' '}
            {mlEval.chronological_validation?.reason} Model V1 and V2 predict single-post likes and comments from follower count and sponsorship status only — they do not predict views, reach, conversions, or ROI.
          </div>
        </section>
      )}
    </div>
  )
}
