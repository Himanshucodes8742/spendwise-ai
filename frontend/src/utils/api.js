export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/$/, '')

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isValidUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value.trim())
}

async function requestJson(path, options = {}, fallbackError = 'Request failed') {
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options)
  } catch {
    throw new Error(
      `Cannot connect to FastAPI backend at ${API_BASE_URL}. Ensure uvicorn is running on port 8000.`
    )
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    const detail =
      typeof data?.detail === 'string'
        ? data.detail
        : Array.isArray(data?.detail) && data.detail[0]?.msg
          ? data.detail[0].msg
          : `${fallbackError} (HTTP ${response.status})`
    const err = new Error(detail)
    err.status = response.status
    throw err
  }

  return data
}

export function normalizeCampaignRecord(record, localPref = null) {
  if (!record) return null

  const mlHistory = Array.isArray(record.ml_predictions)
    ? record.ml_predictions.map((p) => ({
        id: p.id,
        campaign_id: p.campaign_id,
        predicted_likes: Number(p.predicted_likes),
        predicted_comments: Number(p.predicted_comments),
        follower_count: Number(p.follower_count),
        sponsored: Number(p.sponsored),
        model_version: p.model_version,
        created_at: p.created_at,
      }))
    : null

  const aiHistory = Array.isArray(record.ai_analyses)
    ? record.ai_analyses.map((a) => ({
        id: a.id,
        campaign_id: a.campaign_id,
        ml_prediction_id: a.ml_prediction_id,
        gemini_model: a.gemini_model,
        analysis_json: a.analysis_json,
        decision_council_json: a.decision_council_json,
        created_at: a.created_at,
      }))
    : null

  const latestPred = mlHistory?.[0] || null
  const latestAnalysis = aiHistory?.[0] || null
  const linkedPred =
    (latestAnalysis?.ml_prediction_id &&
      mlHistory?.find((p) => p.id === latestAnalysis.ml_prediction_id)) ||
    latestPred

  return {
    id: record.id,
    name: record.campaign_name,
    category: record.category,
    description: record.product_description,
    targetAudience: record.target_audience,
    objective: record.objective,
    budgetInr: Number(record.budget_inr),
    duration: record.duration,
    creatorType: record.creator_type,
    riskPreference: record.risk_preference,
    instructions: record.instructions || '',
    createdAt: record.created_at,
    updatedAt: record.updated_at,
    influencerFollowers: latestPred
      ? Number(latestPred.follower_count)
      : localPref?.influencerFollowers !== undefined
        ? Number(localPref.influencerFollowers)
        : 25000,
    sponsored: latestPred
      ? Number(latestPred.sponsored)
      : localPref?.sponsored === 0 || localPref?.sponsored === 1
        ? Number(localPref.sponsored)
        : 1,
    mlPredictionsHistory: mlHistory,
    aiAnalysesHistory: aiHistory,
    mlPrediction: latestPred
      ? {
          id: latestPred.id,
          predicted_likes: Number(latestPred.predicted_likes),
          predicted_comments: Number(latestPred.predicted_comments),
          inputs: {
            user_followers: Number(latestPred.follower_count),
            sponsored: Number(latestPred.sponsored),
          },
          model_version: latestPred.model_version,
          fetchedAt: latestPred.created_at,
        }
      : null,
    aiAnalysis: latestAnalysis
      ? {
          id: latestAnalysis.id,
          ml_prediction_id: latestAnalysis.ml_prediction_id,
          ml_context: linkedPred
            ? {
                user_followers: Number(linkedPred.follower_count),
                sponsored: Number(linkedPred.sponsored),
                predicted_likes: Number(linkedPred.predicted_likes),
                predicted_comments: Number(linkedPred.predicted_comments),
                source: 'SpendWise ML Model (likes & comments only)',
              }
            : null,
          analysis: latestAnalysis.analysis_json,
          decision_council: latestAnalysis.decision_council_json,
          content_intelligence: latestAnalysis.analysis_json?.content_intelligence || null,
          portfolio_summary: latestAnalysis.analysis_json?.portfolio_evidence || null,
          model_used:
            latestAnalysis.analysis_json?.llm_attribution?.model_used ||
            latestAnalysis.gemini_model,
          provider_used:
            latestAnalysis.analysis_json?.llm_attribution?.provider_used ||
            (String(latestAnalysis.gemini_model || '')
              .toLowerCase()
              .includes('gemini')
              ? 'gemini'
              : 'groq'),
          fallback_used: Boolean(
            latestAnalysis.analysis_json?.llm_attribution?.fallback_used
          ),
          fallback_reason:
            latestAnalysis.analysis_json?.llm_attribution?.fallback_reason || null,
          disclaimer: (() => {
            const pUsed =
              latestAnalysis.analysis_json?.llm_attribution?.provider_used ||
              (String(latestAnalysis.gemini_model || '')
                .toLowerCase()
                .includes('gemini')
                ? 'gemini'
                : 'groq')
            const mUsed =
              latestAnalysis.analysis_json?.llm_attribution?.model_used ||
              latestAnalysis.gemini_model
            const label = formatAIProviderLabel(pUsed)
            return `Engagement counts (likes and comments) are ML-generated estimates from follower count and sponsorship status. Strategic recommendations are generated by ${label} (${mUsed}) and do not estimate views, reach, conversions, or ROI.`
          })(),
          generatedAt: latestAnalysis.created_at,
        }
      : null,
  }
}

function toCampaignApiPayload(data) {
  return {
    campaign_name: String(data.name ?? data.campaign_name ?? '').trim(),
    category: String(data.category ?? 'General').trim() || 'General',
    objective: String(data.objective ?? '').trim(),
    product_description: String(data.description ?? data.product_description ?? '').trim(),
    target_audience: String(data.targetAudience ?? data.target_audience ?? '').trim(),
    budget_inr: Number(data.budgetInr ?? data.budget_inr),
    duration: String(data.duration ?? '30 Days').trim() || '30 Days',
    creator_type: String(data.creatorType ?? data.creator_type ?? 'Micro').trim() || 'Micro',
    risk_preference:
      String(data.riskPreference ?? data.risk_preference ?? 'Balanced').trim() ||
      'Balanced',
    instructions: String(data.instructions ?? '').trim(),
  }
}

export async function checkBackendHealth() {
  return requestJson('/health', {}, 'Backend health check failed')
}

export async function checkDatabaseHealth() {
  return requestJson('/health/db', {}, 'Database health check failed')
}

export async function getCampaigns() {
  const rows = await requestJson('/api/campaigns', {}, 'Failed to load campaigns')
  return Array.isArray(rows) ? rows : []
}

export async function getCampaignById(id) {
  if (!isValidUuid(id)) {
    const err = new Error('Invalid campaign ID format.')
    err.status = 400
    throw err
  }
  return requestJson(`/api/campaigns/${id}`, {}, 'Failed to load campaign details')
}

export async function createCampaign(data) {
  return requestJson(
    '/api/campaigns',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(toCampaignApiPayload(data)),
    },
    'Failed to save campaign'
  )
}

export async function updateCampaign(id, data) {
  if (!isValidUuid(id)) {
    const err = new Error('Invalid campaign ID format.')
    err.status = 400
    throw err
  }
  return requestJson(
    `/api/campaigns/${id}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(toCampaignApiPayload(data)),
    },
    'Failed to update campaign'
  )
}

export async function deleteCampaign(id) {
  if (!isValidUuid(id)) {
    const err = new Error('Invalid campaign ID format.')
    err.status = 400
    throw err
  }
  return requestJson(
    `/api/campaigns/${id}`,
    { method: 'DELETE' },
    'Failed to delete campaign'
  )
}

export async function saveCampaignPrediction(id, { userFollowers, sponsored }) {
  if (!isValidUuid(id)) {
    const err = new Error('Invalid campaign ID format.')
    err.status = 400
    throw err
  }
  const validation = validatePredictionInputs(userFollowers, sponsored)
  if (!validation.valid) {
    throw new Error(validation.error)
  }

  return requestJson(
    `/api/campaigns/${id}/predictions`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validation.payload),
    },
    'Failed to save ML prediction'
  )
}

export function formatAIProviderLabel(providerUsed) {
  if (String(providerUsed || '').toLowerCase() === 'groq') {
    return 'Groq Fallback AI'
  }
  return 'Google Gemini AI'
}

export async function saveCampaignAnalysis(
  id,
  { userFollowers, sponsored, mlPredictionId = null, portfolioSummary = null }
) {
  if (!isValidUuid(id)) {
    const err = new Error('Invalid campaign ID format.')
    err.status = 400
    throw err
  }
  const validation = validatePredictionInputs(userFollowers, sponsored)
  if (!validation.valid) {
    throw new Error(validation.error)
  }

  const body = {
    ...validation.payload,
    ...(mlPredictionId && isValidUuid(mlPredictionId)
      ? { ml_prediction_id: mlPredictionId }
      : {}),
    ...(portfolioSummary ? { portfolio_summary: portfolioSummary } : {}),
  }

  return requestJson(
    `/api/campaigns/${id}/analyses`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    'Failed to save AI campaign analysis'
  )
}

export function validatePredictionInputs(followersRaw, sponsoredRaw) {
  const trimmed = String(followersRaw ?? '').trim()
  if (trimmed === '') {
    return { valid: false, error: 'Please enter an influencer follower count.' }
  }

  const parsedFollowers = Number(trimmed)
  if (!Number.isFinite(parsedFollowers) || !Number.isInteger(parsedFollowers)) {
    return { valid: false, error: 'Follower count must be a whole integer.' }
  }
  if (parsedFollowers < 0) {
    return { valid: false, error: 'Follower count must be 0 or greater.' }
  }

  const sponsored = Number(sponsoredRaw)
  if (sponsored !== 0 && sponsored !== 1) {
    return {
      valid: false,
      error: 'Sponsorship status must be Sponsored (1) or Unsponsored (0).',
    }
  }

  return {
    valid: true,
    payload: {
      user_followers: parsedFollowers,
      sponsored,
    },
  }
}

export async function predictEngagement({ userFollowers, sponsored }) {
  const validation = validatePredictionInputs(userFollowers, sponsored)
  if (!validation.valid) {
    throw new Error(validation.error)
  }

  const data = await requestJson(
    '/api/ml/predict',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validation.payload),
    },
    'ML prediction failed'
  )

  return {
    predicted_likes: Number(data.predicted_likes),
    predicted_comments: Number(data.predicted_comments),
    inputs: validation.payload,
    fetchedAt: new Date().toISOString(),
  }
}

export async function analyzeCampaignWithAI(campaign, mlPrediction) {
  const followers =
    campaign.influencerFollowers !== undefined && campaign.influencerFollowers !== ''
      ? Number(campaign.influencerFollowers)
      : 25000
  const sponsored =
    campaign.sponsored === 0 || campaign.sponsored === 1 ? campaign.sponsored : 1

  const payload = {
    campaign_name: campaign.name || 'SpendWise Campaign',
    category: campaign.category || 'General',
    objective: campaign.objective || 'Awareness',
    product_description: campaign.description || '',
    target_audience: campaign.targetAudience || '',
    budget_inr: Number(campaign.budgetInr) || 0,
    duration: campaign.duration || '30 Days',
    creator_type: campaign.creatorType || 'Micro',
    risk_preference: campaign.riskPreference || 'Balanced',
    instructions: campaign.instructions || '',
    user_followers: followers,
    sponsored,
    predicted_likes: Number(mlPrediction.predicted_likes),
    predicted_comments: Number(mlPrediction.predicted_comments),
  }

  const data = await requestJson(
    '/api/ai/analyze-campaign',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    'AI campaign analysis failed'
  )

  return {
    ...data,
    generatedAt: new Date().toISOString(),
  }
}

export async function getIntelligenceOverview() {
  return requestJson(
    '/api/intelligence/overview',
    {},
    'Failed to load intelligence overview'
  )
}

export async function analyzeContentResonance({
  category = 'General',
  objective = 'Engagement',
  productDescription,
  targetAudience = '',
  instructions = '',
}) {
  return requestJson(
    '/api/content/analyze',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category,
        objective,
        product_description: productDescription,
        target_audience: targetAudience,
        instructions,
      }),
    },
    'Content resonance analysis failed'
  )
}

export async function getSyntheticDemoCandidates() {
  return requestJson(
    '/api/optimizer/demo-candidates',
    {},
    'Failed to load synthetic demo candidates'
  )
}

export async function optimizePortfolio(payload) {
  return requestJson(
    '/api/optimizer/portfolio',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    'Portfolio optimization failed'
  )
}
