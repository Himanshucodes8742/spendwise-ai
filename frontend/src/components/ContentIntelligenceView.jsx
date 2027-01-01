import { useEffect, useState } from 'react'
import { analyzeContentResonance, getIntelligenceOverview } from '../utils/api'
import { CATEGORY_OPTIONS, OBJECTIVE_OPTIONS } from '../utils/storage'
import { SparklesIcon } from './Icons'

const EMOTION_LABELS = [
  'anticipation',
  'joy',
  'trust',
  'surprise',
  'fear',
  'sadness',
  'disgust',
  'anger',
]

export default function ContentIntelligenceView({ activeCampaign }) {
  const [overview, setOverview] = useState(null)
  const [overviewLoading, setOverviewLoading] = useState(true)
  const [overviewError, setOverviewError] = useState('')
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
    let cancelled = false
    async function load() {
      setOverviewLoading(true)
      setOverviewError('')
      try {
        const data = await getIntelligenceOverview()
        if (!cancelled) {
          setOverview(data)
          const domains = Object.keys(data?.influemo_profiles?.categories || {})
          if (domains.length > 0 && !domains.includes(selectedDomain)) {
            setSelectedDomain(domains[0])
          }
        }
      } catch (err) {
        if (!cancelled) {
          setOverviewError(
            err instanceof Error ? err.message : 'Failed to load benchmark profiles.'
          )
        }
      } finally {
        if (!cancelled) setOverviewLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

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
      setAnalyzeError('Please enter at least 5 characters in the product brief.')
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

  const domainCategories = overview?.influemo_profiles?.categories || {}
  const activeDomainProfile = domainCategories[selectedDomain] || null
  const mlEval = overview?.ml_evaluation || null

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <SparklesIcon className="h-3.5 w-3.5" />
              <span>Phase 2 &amp; 3 Engine · InfluEmo + Zenodo V2</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              Content &amp; Engagement Intelligence
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Plutchik 8-emotion lexical resonance grounded in 1,859,046 InfluEmo tokens alongside
              creator-grouped Zenodo V1 vs V2 engagement benchmarks.
            </p>
          </div>
          {activeCampaign && (
            <button
              type="button"
              onClick={handleSyncFromActiveCampaign}
              className="cursor-pointer self-start rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              Load Active Brief: {activeCampaign.name}
            </button>
          )}
        </div>
      </section>

      {/* Brief Content-Resonance Analyzer */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
        <h2 className="text-base font-semibold text-slate-900">
          Campaign Brief Emotion &amp; Resonance Analyzer
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Compares your brief&apos;s Plutchik emotion distribution against the closest InfluEmo
          content domain and your selected campaign objective.
        </p>

        <form onSubmit={handleRunResonance} className="mt-5 grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Brand / Product Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Campaign Objective
            </label>
            <select
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              {OBJECTIVE_OPTIONS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              Product Description &amp; Creator Messaging Hook
            </label>
            <textarea
              rows={3}
              value={productDescription}
              onChange={(e) => setProductDescription(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              placeholder="Describe the product value, proof points, and creator tone..."
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Target Audience
            </label>
            <input
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={analyzing}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {analyzing ? 'Scoring Brief...' : 'Score Content Resonance'}
            </button>
          </div>
        </form>

        {analyzeError && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
            {analyzeError}
          </div>
        )}

        {resonance && (
          <div className="mt-6 space-y-5 border-t border-slate-100 pt-6">
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4">
                <span className="text-[11px] font-semibold tracking-wider text-indigo-700 uppercase">
                  Resonance Score
                </span>
                <p className="mt-1.5 text-3xl font-bold text-slate-900 tabular-nums">
                  {resonance.resonance_score}
                  <span className="text-sm font-medium text-slate-500"> / 100</span>
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Domain: <strong>{resonance.matched_influemo_domain}</strong>
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  Objective Fit
                </span>
                <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                  {resonance.sub_scores?.objective_alignment}%
                </p>
                <p className="mt-1 text-xs text-slate-500">{resonance.campaign_objective}</p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  Domain Tone Similarity
                </span>
                <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                  {resonance.sub_scores?.domain_tone_similarity}%
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  vs {resonance.matched_influemo_domain} corpus
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  Sentiment Balance
                </span>
                <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                  {resonance.sub_scores?.sentiment_balance}%
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Brief Entropy: {resonance.brief_emotion_profile?.normalized_entropy ?? 0}
                </p>
              </div>
            </div>

            {resonance.signals?.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-xs font-semibold tracking-wider text-slate-600 uppercase">
                  Explanatory Signals
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                  {resonance.signals.map((sig, i) => (
                    <li key={i}>• {sig}</li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-[11px] text-slate-500">{resonance.disclaimer}</p>
          </div>
        )}
      </section>

      {/* InfluEmo Corpus Benchmarks */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              InfluEmo Corpus Emotion Profiles (4 Research Domains)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Calculated from 1,859,045 non-null sequential tokens across AI, Climate, Fashion, and Journalist corpora.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {Object.keys(domainCategories).map((dom) => (
              <button
                key={dom}
                type="button"
                onClick={() => setSelectedDomain(dom)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  selectedDomain === dom
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {dom}
              </button>
            ))}
          </div>
        </div>

        {overviewLoading && (
          <p className="mt-4 text-sm text-slate-500">Loading InfluEmo domain statistics...</p>
        )}
        {overviewError && (
          <p className="mt-4 text-sm text-rose-600">{overviewError}</p>
        )}

        {activeDomainProfile && (
          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              {EMOTION_LABELS.map((emo) => {
                const domainShare =
                  (activeDomainProfile.emotion_distribution?.[emo] || 0) * 100
                const briefShare =
                  (resonance?.brief_emotion_profile?.emotion_distribution?.[emo] || 0) * 100
                return (
                  <div key={emo} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold capitalize text-slate-700">{emo}</span>
                      <span className="text-slate-500 tabular-nums">
                        {selectedDomain}: {domainShare.toFixed(1)}%
                        {resonance ? ` · Brief: ${briefShare.toFixed(1)}%` : ''}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-500 transition-all"
                        style={{ width: `${Math.min(100, domainShare * 2)}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="grid grid-cols-2 gap-3 self-start">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <span className="text-[11px] font-semibold text-slate-500 uppercase">
                  Tokens Scored
                </span>
                <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                  {activeDomainProfile.total_tokens?.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <span className="text-[11px] font-semibold text-slate-500 uppercase">
                  Emotional Entropy
                </span>
                <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                  {activeDomainProfile.emotional_entropy_bits} bits
                </p>
                <p className="text-[11px] text-slate-500">
                  Norm: {activeDomainProfile.normalized_entropy}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <span className="text-[11px] font-semibold text-slate-500 uppercase">
                  Positive / Negative
                </span>
                <p className="mt-1 text-base font-bold text-emerald-700 tabular-nums">
                  +{(activeDomainProfile.sentiment?.positive * 100).toFixed(2)}%
                  <span className="mx-1 text-slate-400">/</span>
                  <span className="text-rose-600">
                    -{(activeDomainProfile.sentiment?.negative * 100).toFixed(2)}%
                  </span>
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <span className="text-[11px] font-semibold text-slate-500 uppercase">
                  Neutrality
                </span>
                <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                  {(activeDomainProfile.sentiment?.neutral * 100).toFixed(1)}%
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ML V1 vs V2 Validation Summary */}
      {mlEval?.targets && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900">
            Zenodo Quantitative Engagement Benchmark (V1 Preserved vs V2)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {mlEval.split_strategy} · {mlEval.influemo_merge_decision?.reason}
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 uppercase">
                <tr>
                  <th className="py-2.5 pr-4">Target</th>
                  <th className="py-2.5 pr-4">Selected Model (V2)</th>
                  <th className="py-2.5 pr-4">Test MAE</th>
                  <th className="py-2.5 pr-4">Test RMSE</th>
                  <th className="py-2.5 pr-4">Test RMSLE (vs V1)</th>
                  <th className="py-2.5 pr-4">5-Fold GroupCV RMSLE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {['likes', 'comments'].map((targetKey) => {
                  const t = mlEval.targets[targetKey]
                  const bestName = t?.v2_selected_model
                  const cand = t?.candidates?.[bestName]
                  const ov = cand?.overall || {}
                  const cv = cand?.group_cv_5fold || {}
                  const delta = t?.delta_vs_v1?.rmsle_change
                  return (
                    <tr key={targetKey}>
                      <td className="py-3 pr-4 font-semibold capitalize">{targetKey}</td>
                      <td className="py-3 pr-4 font-mono text-[11px]">{bestName}</td>
                      <td className="py-3 pr-4 tabular-nums">{ov.mae}</td>
                      <td className="py-3 pr-4 tabular-nums">{ov.rmse}</td>
                      <td className="py-3 pr-4 tabular-nums">
                        {ov.rmsle}{' '}
                        <span className="text-emerald-700">({delta})</span>
                      </td>
                      <td className="py-3 pr-4 tabular-nums">
                        {cv.cv_rmsle_mean} ± {cv.cv_rmsle_std}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <strong>Validation Disclosure:</strong>{' '}
            {mlEval.chronological_validation?.reason} Model V1 and V2 predict single-post likes and
            comments from follower count and sponsorship status only — they do not predict views,
            reach, conversions, or ROI.
          </div>
        </section>
      )}
    </div>
  )
}
