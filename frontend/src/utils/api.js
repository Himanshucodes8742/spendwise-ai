export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/$/, '')

export async function checkBackendHealth() {
  const response = await fetch(`${API_BASE_URL}/health`)
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`)
  }
  return response.json()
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
    return { valid: false, error: 'Sponsorship status must be Sponsored (1) or Unsponsored (0).' }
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

  let response
  try {
    response = await fetch(`${API_BASE_URL}/api/ml/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validation.payload),
    })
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
          : `Request failed with HTTP ${response.status}`
    throw new Error(detail)
  }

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

  let response
  try {
    response = await fetch(`${API_BASE_URL}/api/ai/analyze-campaign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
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
          : `Gemini analysis failed with HTTP ${response.status}`
    throw new Error(detail)
  }

  return {
    ...data,
    generatedAt: new Date().toISOString(),
  }
}
