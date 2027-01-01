import { useEffect, useRef, useState } from 'react'
import { validatePredictionInputs } from '../utils/api'
import { formatINR, SAMPLE_CAMPAIGN_FORM } from '../utils/storage'
import { ArrowRightIcon, SparklesIcon } from './Icons'
import MLPredictionPanel from './MLPredictionPanel'

const CATEGORIES = [
  'D2C Skincare & Beauty',
  'Consumer Tech & Audio',
  'Health & Nutrition',
  'Fashion & Apparel',
  'FinTech & Payments',
  'Food & Beverage',
  'EdTech & Learning',
  'SaaS & Productivity',
  'Other',
]

const OBJECTIVES = [
  {
    value: 'Awareness',
    subtitle: 'Maximize unique impressions and brand recall across new audiences.',
  },
  {
    value: 'Engagement',
    subtitle: 'Drive saves, shares, comments, and authentic community conversation.',
  },
  {
    value: 'Conversions',
    subtitle: 'Optimize for link clicks, promo code redemptions, and direct sales.',
  },
]

const DURATIONS = ['14 Days', '30 Days', '45 Days', '60 Days', '90 Days']

const CREATOR_TYPES = [
  { value: 'Nano', range: '1K – 10K' },
  { value: 'Micro', range: '10K – 100K' },
  { value: 'Mid-tier', range: '100K – 500K' },
  { value: 'Macro', range: '500K+' },
  { value: 'Any', range: 'Mixed Pool' },
]

const RISK_OPTIONS = [
  {
    value: 'Conservative',
    hint: 'Proven creators with steady historical engagement and predictable CPM.',
  },
  {
    value: 'Balanced',
    hint: 'Blend of reliable core creators and high-upside emerging voices.',
  },
  {
    value: 'Aggressive',
    hint: 'Higher viral upside via experimental formats and fast-rising creators.',
  },
]

const EMPTY_FORM = {
  name: '',
  category: '',
  description: '',
  targetAudience: '',
  objective: 'Awareness',
  budgetInr: '',
  duration: '30 Days',
  creatorType: 'Micro',
  influencerFollowers: '',
  sponsored: 1,
  riskPreference: 'Balanced',
  instructions: '',
}

const FIELD_IDS = {
  name: 'campaign-name',
  category: 'brand-category',
  description: 'product-description',
  targetAudience: 'target-audience',
  budgetInr: 'budget-inr',
  duration: 'campaign-duration',
}

function toFormState(initialCampaign) {
  if (!initialCampaign) return EMPTY_FORM
  return {
    name: initialCampaign.name || '',
    category: initialCampaign.category || '',
    description: initialCampaign.description || '',
    targetAudience: initialCampaign.targetAudience || '',
    objective: initialCampaign.objective || 'Awareness',
    budgetInr: String(initialCampaign.budgetInr || ''),
    duration: initialCampaign.duration || '30 Days',
    creatorType: initialCampaign.creatorType || 'Micro',
    influencerFollowers:
      initialCampaign.influencerFollowers !== undefined
        ? String(initialCampaign.influencerFollowers)
        : '',
    sponsored:
      initialCampaign.sponsored === 0 || initialCampaign.sponsored === 1
        ? initialCampaign.sponsored
        : 1,
    riskPreference: initialCampaign.riskPreference || 'Balanced',
    instructions: initialCampaign.instructions || '',
  }
}

export default function CampaignBuilderView({
  initialCampaign,
  prefillScenario = null,
  onSubmitCampaign,
  onCancel,
  saving = false,
  saveError = '',
}) {
  const [form, setForm] = useState(() =>
    prefillScenario
      ? {
          ...EMPTY_FORM,
          category: prefillScenario.category || '',
          objective: prefillScenario.objective || 'Engagement',
          budgetInr: String(prefillScenario.budgetInr || ''),
          description: prefillScenario.description || '',
          targetAudience: prefillScenario.targetAudience || '',
          influencerFollowers: String(prefillScenario.followers || ''),
          sponsored: prefillScenario.sponsored === 0 ? 0 : 1,
        }
      : toFormState(initialCampaign)
  )

  const [mlPrediction, setMlPrediction] = useState(
    () => initialCampaign?.mlPrediction || null
  )
  const [errors, setErrors] = useState({})
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const formRef = useRef(null)

  useEffect(() => {
    if (prefillScenario) {
      setForm({
        ...EMPTY_FORM,
        category: prefillScenario.category || '',
        objective: prefillScenario.objective || 'Engagement',
        budgetInr: String(prefillScenario.budgetInr || ''),
        description: prefillScenario.description || '',
        targetAudience: prefillScenario.targetAudience || '',
        influencerFollowers: String(prefillScenario.followers || ''),
        sponsored: prefillScenario.sponsored === 0 ? 0 : 1,
      })
      setMlPrediction(null)
      setErrors({})
      setSubmitAttempted(false)
      return
    }
    setForm(toFormState(initialCampaign))
    setMlPrediction(initialCampaign?.mlPrediction || null)
    setErrors({})
    setSubmitAttempted(false)
  }, [initialCampaign, prefillScenario])

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (field === 'influencerFollowers' || field === 'sponsored') {
      setMlPrediction(null)
    }
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  function validate(values) {
    const nextErrors = {}

    if (!values.name.trim() || values.name.trim().length < 3) {
      nextErrors.name = 'Enter a campaign name (at least 3 characters).'
    }
    if (!values.category.trim()) {
      nextErrors.category = 'Select a product or brand category.'
    }
    if (!values.description.trim() || values.description.trim().length < 15) {
      nextErrors.description =
        'Describe your product or offer (at least 15 characters).'
    }
    if (!values.targetAudience.trim() || values.targetAudience.trim().length < 8) {
      nextErrors.targetAudience =
        'Specify your target audience (age, region, interests).'
    }
    if (!values.objective) {
      nextErrors.objective = 'Choose a campaign objective.'
    }

    const numericBudget = Number(values.budgetInr)
    if (!values.budgetInr || !Number.isFinite(numericBudget) || numericBudget < 5000) {
      nextErrors.budgetInr = 'Enter a valid budget of at least ₹5,000 INR.'
    } else if (numericBudget > 100000000) {
      nextErrors.budgetInr = 'Budget cannot exceed ₹10,00,00,000 INR.'
    }

    if (!values.duration) {
      nextErrors.duration = 'Select a campaign duration.'
    }
    if (!values.creatorType) {
      nextErrors.creatorType = 'Choose a preferred creator tier.'
    }

    const mlValidation = validatePredictionInputs(
      values.influencerFollowers,
      values.sponsored
    )
    if (!mlValidation.valid) {
      nextErrors.influencerFollowers = mlValidation.error
    }

    if (!values.riskPreference) {
      nextErrors.riskPreference = 'Select a risk preference.'
    }

    return nextErrors
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (saving) return
    setSubmitAttempted(true)

    const validationErrors = validate(form)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      const firstKey = Object.keys(validationErrors).find((k) => FIELD_IDS[k])
      if (firstKey) {
        document.getElementById(FIELD_IDS[firstKey])?.focus()
      }
      return
    }

    onSubmitCampaign({
      id: initialCampaign?.id || null,
      name: form.name.trim(),
      category: form.category.trim(),
      description: form.description.trim(),
      targetAudience: form.targetAudience.trim(),
      objective: form.objective,
      budgetInr: Math.round(Number(form.budgetInr)),
      duration: form.duration,
      creatorType: form.creatorType,
      influencerFollowers: Number(form.influencerFollowers),
      sponsored: Number(form.sponsored),
      mlPrediction,
      riskPreference: form.riskPreference,
      instructions: form.instructions.trim(),
    })
  }

  function handleFillSample() {
    setForm(SAMPLE_CAMPAIGN_FORM)
    setMlPrediction(null)
    setErrors({})
    setSubmitAttempted(false)
  }

  function handleReset() {
    setForm(EMPTY_FORM)
    setMlPrediction(null)
    setErrors({})
    setSubmitAttempted(false)
  }

  const errorCount = Object.keys(errors).length
  const parsedBudget = Number(form.budgetInr)

  return (
    <div className="sw-enter mx-auto max-w-6xl space-y-6">
      {/* Dark Chromatic Architect Header */}
      <section className="sw-dark-hero p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="font-mono text-[11px] font-semibold tracking-wider text-emerald-300">
              CAMPAIGN ARCHITECT · NEON POSTGRESQL
            </span>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white">
              {initialCampaign ? 'Edit Campaign Brief' : 'Campaign Builder'}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Assemble your brand brief, INR budget ceiling, and creator tier constraints with live ML engagement estimation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleFillSample}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-violet-400/50 bg-violet-600/25 px-3.5 py-2 text-xs font-semibold text-violet-100 transition-colors hover:bg-violet-600/40"
            >
              <SparklesIcon className="h-3.5 w-3.5 text-cyan-300" />
              <span>Fill Sample Brief</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[38px] cursor-pointer rounded-lg border border-[#2E2554] bg-[#100D24]/80 px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-500"
            >
              Clear
            </button>
          </div>
        </div>
      </section>

      {prefillScenario && !initialCampaign && (
        <div role="status" className="rounded-xl border border-cyan-300 bg-cyan-50 px-4 py-3 text-xs text-cyan-950">
          Loaded parameters from <strong>{prefillScenario.label}</strong> in What-if Studio. Add a Campaign Name and save to persist in Neon PostgreSQL.
        </div>
      )}

      {submitAttempted && errorCount > 0 && (
        <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          Fix the {errorCount} highlighted field{errorCount > 1 ? 's' : ''} below before saving your campaign brief.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-6 lg:col-span-8">
          {/* Step 1 */}
          <section className="sw-panel border-l-4 border-l-violet-500 p-6">
            <div className="mb-5 border-b border-violet-100 pb-4">
              <span className="font-mono text-[11px] font-semibold text-violet-700">
                STEP 01 / 04
              </span>
              <h2 className="mt-0.5 text-base font-semibold text-[#100D24]">
                Campaign Identity &amp; Product
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="campaign-name" className="block text-sm font-medium text-slate-800">
                  Campaign Name <span className="text-rose-600" aria-hidden="true">*</span>
                </label>
                <input
                  id="campaign-name"
                  name="campaign_name"
                  type="text"
                  autoComplete="off"
                  value={form.name}
                  aria-invalid={errors.name ? 'true' : undefined}
                  aria-describedby={errors.name ? 'err-name' : undefined}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="e.g. Monsoon Glow Vitamin C Launch…"
                  className={`mt-1.5 w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 ${
                    errors.name ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-white'
                  }`}
                />
                {errors.name && (
                  <p id="err-name" className="mt-1.5 text-xs font-medium text-rose-700">{errors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="brand-category" className="block text-sm font-medium text-slate-800">
                  Product / Brand Category <span className="text-rose-600" aria-hidden="true">*</span>
                </label>
                <select
                  id="brand-category"
                  name="category"
                  value={form.category}
                  aria-invalid={errors.category ? 'true' : undefined}
                  aria-describedby={errors.category ? 'err-category' : undefined}
                  onChange={(e) => updateField('category', e.target.value)}
                  className={`mt-1.5 w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 ${
                    errors.category ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-white'
                  }`}
                >
                  <option value="">Select a category…</option>
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                {errors.category && (
                  <p id="err-category" className="mt-1.5 text-xs font-medium text-rose-700">{errors.category}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="product-description" className="block text-sm font-medium text-slate-800">
                  Product Description <span className="text-rose-600" aria-hidden="true">*</span>
                </label>
                <textarea
                  id="product-description"
                  name="product_description"
                  rows={3}
                  value={form.description}
                  aria-invalid={errors.description ? 'true' : undefined}
                  aria-describedby={errors.description ? 'err-description' : undefined}
                  onChange={(e) => updateField('description', e.target.value)}
                  placeholder="Describe what you are promoting, key differentiators, price point, and core value proposition…"
                  className={`mt-1.5 w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 ${
                    errors.description ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-white'
                  }`}
                />
                {errors.description && (
                  <p id="err-description" className="mt-1.5 text-xs font-medium text-rose-700">{errors.description}</p>
                )}
              </div>
            </div>
          </section>

          {/* Step 2 */}
          <section className="sw-panel border-l-4 border-l-cyan-500 p-6">
            <div className="mb-5 border-b border-violet-100 pb-4">
              <span className="font-mono text-[11px] font-semibold text-cyan-700">
                STEP 02 / 04
              </span>
              <h2 className="mt-0.5 text-base font-semibold text-[#100D24]">
                Audience &amp; Strategic Objective
              </h2>
            </div>

            <div className="space-y-5">
              <div>
                <label htmlFor="target-audience" className="block text-sm font-medium text-slate-800">
                  Target Audience <span className="text-rose-600" aria-hidden="true">*</span>
                </label>
                <input
                  id="target-audience"
                  name="target_audience"
                  type="text"
                  autoComplete="off"
                  value={form.targetAudience}
                  aria-invalid={errors.targetAudience ? 'true' : undefined}
                  aria-describedby={errors.targetAudience ? 'err-audience' : undefined}
                  onChange={(e) => updateField('targetAudience', e.target.value)}
                  placeholder="e.g. Urban Gen-Z & Millennials (20–32), Tier-1 & Tier-2 India…"
                  className={`mt-1.5 w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 ${
                    errors.targetAudience ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-white'
                  }`}
                />
                {errors.targetAudience && (
                  <p id="err-audience" className="mt-1.5 text-xs font-medium text-rose-700">{errors.targetAudience}</p>
                )}
              </div>

              <div>
                <span id="obj-group-label" className="block text-sm font-medium text-slate-800">
                  Campaign Objective <span className="text-rose-600" aria-hidden="true">*</span>
                </span>
                <div role="radiogroup" aria-labelledby="obj-group-label" className="mt-2 grid gap-3 sm:grid-cols-3">
                  {OBJECTIVES.map((item) => {
                    const selected = form.objective === item.value
                    return (
                      <button
                        key={item.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => updateField('objective', item.value)}
                        className={`min-h-[44px] cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                          selected
                            ? 'border-violet-600 bg-violet-50/80 ring-1 ring-violet-600'
                            : 'border-slate-200 bg-white hover:border-violet-300 hover:bg-[#F7F5FC]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-slate-900">{item.value}</span>
                          <span
                            aria-hidden="true"
                            className={`h-3.5 w-3.5 rounded-full border ${
                              selected ? 'border-4 border-violet-600 bg-white' : 'border-slate-300 bg-white'
                            }`}
                          />
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.subtitle}</p>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Step 3 */}
          <section className="sw-panel border-l-4 border-l-emerald-500 p-6">
            <div className="mb-5 border-b border-violet-100 pb-4">
              <span className="font-mono text-[11px] font-semibold text-emerald-700">
                STEP 03 / 04
              </span>
              <h2 className="mt-0.5 text-base font-semibold text-[#100D24]">
                Budget, Timeline &amp; Creator Mix
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="budget-inr" className="block text-sm font-medium text-slate-800">
                  Total Budget (INR) <span className="text-rose-600" aria-hidden="true">*</span>
                </label>
                <div className="relative mt-1.5">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-slate-500">
                    ₹
                  </span>
                  <input
                    id="budget-inr"
                    name="budget_inr"
                    type="number"
                    min="5000"
                    step="1000"
                    inputMode="numeric"
                    value={form.budgetInr}
                    aria-invalid={errors.budgetInr ? 'true' : undefined}
                    aria-describedby={errors.budgetInr ? 'err-budget' : undefined}
                    onChange={(e) => updateField('budgetInr', e.target.value)}
                    placeholder="450000"
                    className={`w-full rounded-lg border py-2.5 pr-3.5 pl-8 font-mono text-sm text-slate-900 tabular-nums placeholder:text-slate-400 ${
                      errors.budgetInr ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-white'
                    }`}
                  />
                </div>
                {Number.isFinite(parsedBudget) && parsedBudget > 0 && !errors.budgetInr && (
                  <p className="mt-1.5 text-xs font-medium text-slate-500">
                    Formatted: <span className="font-mono text-slate-800">{formatINR(parsedBudget)}</span>
                  </p>
                )}
                {errors.budgetInr && (
                  <p id="err-budget" className="mt-1.5 text-xs font-medium text-rose-700">{errors.budgetInr}</p>
                )}
              </div>

              <div>
                <label htmlFor="campaign-duration" className="block text-sm font-medium text-slate-800">
                  Campaign Duration <span className="text-rose-600" aria-hidden="true">*</span>
                </label>
                <select
                  id="campaign-duration"
                  name="duration"
                  value={form.duration}
                  onChange={(e) => updateField('duration', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                >
                  {DURATIONS.map((duration) => (
                    <option key={duration} value={duration}>{duration}</option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <span id="creator-type-label" className="block text-sm font-medium text-slate-800">
                  Preferred Creator Tier <span className="text-rose-600" aria-hidden="true">*</span>
                </span>
                <div role="radiogroup" aria-labelledby="creator-type-label" className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                  {CREATOR_TYPES.map((item) => {
                    const selected = form.creatorType === item.value
                    return (
                      <button
                        key={item.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => updateField('creatorType', item.value)}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-2.5 text-center transition-colors ${
                          selected
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-600'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-sm font-semibold">{item.value}</div>
                        <div className="mt-0.5 font-mono text-[11px] text-slate-500">{item.range}</div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="sm:col-span-2">
                <span id="risk-pref-label" className="block text-sm font-medium text-slate-800">
                  Risk Preference <span className="text-rose-600" aria-hidden="true">*</span>
                </span>
                <div role="radiogroup" aria-labelledby="risk-pref-label" className="mt-2 grid gap-3 sm:grid-cols-3">
                  {RISK_OPTIONS.map((item) => {
                    const selected = form.riskPreference === item.value
                    return (
                      <button
                        key={item.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => updateField('riskPreference', item.value)}
                        className={`min-h-[44px] cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                          selected
                            ? 'border-violet-600 bg-violet-50/70 ring-1 ring-violet-600'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-sm font-semibold text-slate-900">{item.value}</div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.hint}</p>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Live ML Engagement Predictor */}
          <div className="space-y-2">
            <MLPredictionPanel
              followers={form.influencerFollowers}
              sponsored={form.sponsored}
              onFollowersChange={(val) => updateField('influencerFollowers', val)}
              onSponsoredChange={(val) => updateField('sponsored', val)}
              prediction={mlPrediction}
              onPredictionResult={setMlPrediction}
              title="Creator Engagement Prediction (ML)"
              subtitle="Test follower count and sponsorship type to attach live predicted likes & comments."
            />
            {errors.influencerFollowers && (
              <p role="alert" className="px-1 text-xs font-medium text-rose-700">
                {errors.influencerFollowers}
              </p>
            )}
          </div>

          {/* Step 4 */}
          <section className="sw-panel border-l-4 border-l-amber-400 p-6">
            <div className="mb-5 border-b border-violet-100 pb-4">
              <span className="font-mono text-[11px] font-semibold text-amber-800">
                STEP 04 / 04
              </span>
              <h2 className="mt-0.5 text-base font-semibold text-[#100D24]">
                Additional Campaign Instructions
              </h2>
            </div>

            <div>
              <label htmlFor="campaign-instructions" className="block text-sm font-medium text-slate-800">
                Deliverables, Platform Focus &amp; Guardrails{' '}
                <span className="text-xs font-normal text-slate-500">(Optional)</span>
              </label>
              <textarea
                id="campaign-instructions"
                name="instructions"
                rows={3}
                value={form.instructions}
                onChange={(e) => updateField('instructions', e.target.value)}
                placeholder="e.g. Focus on Instagram Reels and YouTube Shorts, require promo code tracking, avoid competitor mentions…"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>
          </section>

          {saveError && (
            <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900">
              {saveError}
            </div>
          )}

          <div className="sw-panel flex flex-col-reverse justify-between gap-3 p-5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              className="min-h-[42px] cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Back to Dashboard
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#100D24] px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" />
                  <span>{initialCampaign ? 'Updating in Neon…' : 'Saving to Neon…'}</span>
                </>
              ) : (
                <>
                  <span>
                    {initialCampaign ? 'Update & View Campaign Summary' : 'Save & View Campaign Summary'}
                  </span>
                  <ArrowRightIcon className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Sticky Live Brief Preview Rail */}
        <aside className="lg:col-span-4">
          <div className="sw-dark-card sticky top-20 space-y-4 p-5">
            <div className="flex items-center justify-between border-b border-[#2E2554] pb-3">
              <span className="font-mono text-[11px] font-semibold text-cyan-300">
                LIVE BRIEF TELEMETRY
              </span>
              <span className="rounded bg-emerald-400/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                Ready for Neon
              </span>
            </div>

            <div>
              <span className="text-[11px] text-slate-400">Campaign Title</span>
              <p className="mt-0.5 truncate text-base font-bold text-white">
                {form.name.trim() || 'Untitled Campaign Brief'}
              </p>
              <p className="text-xs text-violet-300">
                {form.category || 'Category not selected'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-[#2E2554] bg-[#100D24] p-3">
                <span className="text-[10px] text-slate-400">Budget</span>
                <p className="mt-0.5 font-mono text-sm font-bold text-emerald-300 tabular-nums">
                  {Number.isFinite(parsedBudget) && parsedBudget > 0 ? formatINR(parsedBudget) : '—'}
                </p>
              </div>
              <div className="rounded-lg border border-[#2E2554] bg-[#100D24] p-3">
                <span className="text-[10px] text-slate-400">Objective</span>
                <p className="mt-0.5 text-sm font-bold text-white">{form.objective}</p>
              </div>
              <div className="rounded-lg border border-[#2E2554] bg-[#100D24] p-3">
                <span className="text-[10px] text-slate-400">Tier &amp; Duration</span>
                <p className="mt-0.5 text-xs font-semibold text-slate-200">
                  {form.creatorType} · {form.duration}
                </p>
              </div>
              <div className="rounded-lg border border-[#2E2554] bg-[#100D24] p-3">
                <span className="text-[10px] text-slate-400">Risk Posture</span>
                <p className="mt-0.5 text-xs font-semibold text-amber-300">
                  {form.riskPreference}
                </p>
              </div>
            </div>

            {mlPrediction && (
              <div className="rounded-lg border border-cyan-500/35 bg-cyan-500/10 p-3 text-xs">
                <span className="font-mono text-[10px] font-semibold text-cyan-300">
                  ATTACHED ML ESTIMATE
                </span>
                <p className="mt-1 font-mono font-bold text-white tabular-nums">
                  {mlPrediction.predicted_likes.toLocaleString('en-IN')} likes ·{' '}
                  {mlPrediction.predicted_comments.toLocaleString('en-IN')} comments
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
