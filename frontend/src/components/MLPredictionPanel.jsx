import { useId, useState } from 'react'
import {
  API_BASE_URL,
  predictEngagement,
  validatePredictionInputs,
} from '../utils/api'
import AnimatedNumber from './AnimatedNumber'
import { SparklesIcon } from './Icons'

const FOLLOWER_PRESETS = [
  { label: '0', value: '0' },
  { label: '5K', value: '5000' },
  { label: '25K', value: '25000' },
  { label: '100K', value: '100000' },
  { label: '500K', value: '500000' },
]

export default function MLPredictionPanel({
  followers,
  sponsored,
  onFollowersChange,
  onSponsoredChange,
  prediction,
  onPredictionResult,
  title = 'ML Engagement Predictor',
  subtitle = 'Live scikit-learn inference via POST /api/ml/predict',
  compact = false,
}) {
  const inputId = useId()
  const errorId = useId()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handlePredict() {
    const validation = validatePredictionInputs(followers, sponsored)
    if (!validation.valid) {
      setError(validation.error)
      return
    }

    setLoading(true)
    setError('')

    try {
      const result = await predictEngagement({
        userFollowers: validation.payload.user_followers,
        sponsored: validation.payload.sponsored,
      })
      onPredictionResult?.(result)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to fetch ML prediction from backend.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="sw-panel border-t-4 border-t-cyan-500 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-violet-100 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-[#100D24]">{title}</h3>
            <span className="inline-flex items-center gap-1 rounded border border-cyan-200 bg-cyan-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-800">
              Zenodo V2 ML
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600">{subtitle}</p>
        </div>

        <button
          type="button"
          onClick={handlePredict}
          disabled={loading}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-700 to-violet-700 px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
        >
          {loading ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" />
              <span>Predicting…</span>
            </>
          ) : (
            <>
              <SparklesIcon className="h-4 w-4 text-cyan-200" />
              <span>Predict Engagement</span>
            </>
          )}
        </button>
      </div>

      {/* Interactive Inputs */}
      <div className={`mt-4 grid gap-4 ${compact ? 'sm:grid-cols-2' : 'md:grid-cols-2'}`}>
        <div>
          <label htmlFor={inputId} className="block text-xs font-semibold text-slate-800">
            Influencer Followers
          </label>
          <input
            id={inputId}
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            value={followers}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? errorId : undefined}
            onChange={(e) => {
              setError('')
              onFollowersChange?.(e.target.value)
            }}
            placeholder="e.g. 25000…"
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-cyan-600"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {FOLLOWER_PRESETS.map((preset) => {
              const active = String(followers) === preset.value
              return (
                <button
                  key={preset.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setError('')
                    onFollowersChange?.(preset.value)
                  }}
                  className={`min-h-[30px] cursor-pointer rounded-md border px-2.5 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-cyan-600 bg-cyan-50 text-cyan-900'
                      : 'border-slate-200 bg-[#F7F5FC] text-slate-700 hover:bg-violet-50'
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold text-slate-800">
            Post Sponsorship Type
          </span>
          <div className="mt-1.5 grid grid-cols-2 gap-2.5">
            {[
              { value: 1, label: 'Sponsored (1)', hint: 'Paid collaboration' },
              { value: 0, label: 'Unsponsored (0)', hint: 'Organic post' },
            ].map((option) => {
              const selected = Number(sponsored) === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setError('')
                    onSponsoredChange?.(option.value)
                  }}
                  className={`min-h-[44px] cursor-pointer rounded-lg border p-2.5 text-left transition-colors ${
                    selected
                      ? 'border-violet-600 bg-violet-50 ring-1 ring-violet-600'
                      : 'border-slate-200 bg-white hover:border-violet-300 hover:bg-[#F7F5FC]'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900">{option.label}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{option.hint}</div>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div
          id={errorId}
          role="alert"
          className="mt-4 rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-900"
        >
          <div>{error}</div>
          <div className="mt-1 text-[11px] text-rose-700">
            Verify FastAPI is running at <code className="font-mono">{API_BASE_URL}/api/ml/predict</code>.
          </div>
        </div>
      )}

      {/* Prediction Results */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2" aria-live="polite">
        <div className="rounded-xl border border-cyan-200 bg-gradient-to-br from-white to-cyan-50/70 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-cyan-900">Predicted Likes</span>
            <span className="rounded bg-cyan-100/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-900">
              ML Output
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#100D24] tabular-nums">
            {prediction ? <AnimatedNumber value={prediction.predicted_likes} /> : '—'}
          </p>
          <p className="mt-1 text-[11px] text-slate-600">
            {prediction
              ? `${prediction.inputs.user_followers.toLocaleString('en-IN')} followers (${
                  prediction.inputs.sponsored === 1 ? 'Sponsored' : 'Unsponsored'
                })`
              : 'Click Predict Engagement for live inference'}
          </p>
        </div>

        <div className="rounded-xl border border-violet-200 bg-gradient-to-br from-white to-violet-50/70 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-violet-900">Predicted Comments</span>
            <span className="rounded bg-violet-100/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-900">
              ML Output
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#100D24] tabular-nums">
            {prediction ? <AnimatedNumber value={prediction.predicted_comments} /> : '—'}
          </p>
          <p className="mt-1 text-[11px] text-slate-600">
            {prediction
              ? `Updated ${new Intl.DateTimeFormat('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                }).format(new Date(prediction.fetchedAt))}`
              : 'Calculated live by HistGradientBoosting'}
          </p>
        </div>
      </div>

      {/* Model Scope Disclaimer */}
      <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50/80 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-950">
        <span className="font-semibold">Model Scope:</span> Predicts expected single-post{' '}
        <span className="font-semibold">likes and comments</span> from follower count and sponsorship status only. Does not predict views, reach, conversions, or ROI.
      </p>
    </div>
  )
}
