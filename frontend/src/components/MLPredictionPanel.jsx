import { useState } from 'react'
import { SparklesIcon } from './Icons'
import {
  API_BASE_URL,
  predictEngagement,
  validatePredictionInputs,
} from '../utils/api'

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
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
              <SparklesIcon className="h-3 w-3" />
              <span>ML-Generated Estimate</span>
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        </div>

        <button
          type="button"
          onClick={handlePredict}
          disabled={loading}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
        >
          {loading ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              <span>Predicting...</span>
            </>
          ) : (
            <>
              <SparklesIcon className="h-4 w-4" />
              <span>Predict Engagement</span>
            </>
          )}
        </button>
      </div>

      {/* Interactive Inputs */}
      <div className={`mt-4 grid gap-4 ${compact ? 'sm:grid-cols-2' : 'md:grid-cols-2'}`}>
        <div>
          <label
            htmlFor={`ml-followers-${title.replace(/\s+/g, '-').toLowerCase()}`}
            className="block text-xs font-semibold tracking-wide text-slate-600 uppercase"
          >
            Influencer Followers
          </label>
          <input
            id={`ml-followers-${title.replace(/\s+/g, '-').toLowerCase()}`}
            type="number"
            min="0"
            step="1"
            value={followers}
            onChange={(e) => {
              setError('')
              onFollowersChange?.(e.target.value)
            }}
            placeholder="e.g., 25000"
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {FOLLOWER_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => {
                  setError('')
                  onFollowersChange?.(preset.value)
                }}
                className={`cursor-pointer rounded-lg border px-2 py-0.5 text-[11px] font-medium transition ${
                  String(followers) === preset.value
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold tracking-wide text-slate-600 uppercase">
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
                  onClick={() => {
                    setError('')
                    onSponsoredChange?.(option.value)
                  }}
                  className={`cursor-pointer rounded-xl border p-2.5 text-left transition ${
                    selected
                      ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900">
                    {option.label}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{option.hint}</div>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Error / Backend Disconnected Banner */}
      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
        >
          <div>{error}</div>
          <div className="mt-1 text-[11px] text-rose-600">
            Endpoint: <code>{API_BASE_URL}/api/ml/predict</code>
          </div>
        </div>
      )}

      {/* Prediction Results */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Predicted Likes
            </span>
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
              ML Output
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {prediction ? prediction.predicted_likes.toLocaleString('en-IN') : '—'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {prediction
              ? `For ${prediction.inputs.user_followers.toLocaleString('en-IN')} followers · ${
                  prediction.inputs.sponsored === 1 ? 'Sponsored (1)' : 'Unsponsored (0)'
                }`
              : 'Click "Predict Engagement" to query FastAPI'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Predicted Comments
            </span>
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
              ML Output
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {prediction ? prediction.predicted_comments.toLocaleString('en-IN') : '—'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {prediction
              ? `Updated ${new Date(prediction.fetchedAt).toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}`
              : 'Calculated live by HistGradientBoosting model'}
          </p>
        </div>
      </div>

      {/* Model Scope Disclaimer */}
      <p className="mt-4 rounded-xl border border-amber-200/70 bg-amber-50/60 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-900">
        <span className="font-semibold">Model Scope:</span> Predicts expected post{' '}
        <span className="font-semibold">likes and comments</span> from follower count
        and sponsorship status only. Does not predict views, reach, conversions, or
        ROI.
      </p>
    </div>
  )
}
