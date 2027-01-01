const CAMPAIGNS_STORAGE_KEY = 'spendwise_ai_campaigns_v1'
const ACTIVE_CAMPAIGN_KEY = 'spendwise_ai_active_campaign_id_v1'
const UI_PREFS_STORAGE_KEY = 'spendwise_ai_campaign_ui_prefs_v1'
const MIGRATION_STATE_KEY = 'spendwise_ai_neon_migration_v1'

export const CATEGORY_OPTIONS = [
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

export const OBJECTIVE_OPTIONS = ['Awareness', 'Engagement', 'Conversions']

export function formatINR(amount) {
  const numeric = Number(amount)
  if (!Number.isFinite(numeric)) return '₹0'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(numeric)
}

export function loadCampaigns() {
  try {
    const raw = localStorage.getItem(CAMPAIGNS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveCampaigns(campaigns) {
  try {
    localStorage.setItem(CAMPAIGNS_STORAGE_KEY, JSON.stringify(campaigns))
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function loadActiveCampaignId() {
  try {
    return localStorage.getItem(ACTIVE_CAMPAIGN_KEY) || null
  } catch {
    return null
  }
}

export function saveActiveCampaignId(id) {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_CAMPAIGN_KEY, id)
    } else {
      localStorage.removeItem(ACTIVE_CAMPAIGN_KEY)
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadCampaignUiPrefs() {
  try {
    const raw = localStorage.getItem(UI_PREFS_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function saveCampaignUiPref(campaignId, prefs) {
  if (!campaignId) return
  try {
    const current = loadCampaignUiPrefs()
    current[campaignId] = { ...(current[campaignId] || {}), ...prefs }
    localStorage.setItem(UI_PREFS_STORAGE_KEY, JSON.stringify(current))
  } catch {
    // Ignore storage errors
  }
}

export function removeCampaignUiPref(campaignId) {
  if (!campaignId) return
  try {
    const current = loadCampaignUiPrefs()
    delete current[campaignId]
    localStorage.setItem(UI_PREFS_STORAGE_KEY, JSON.stringify(current))
  } catch {
    // Ignore storage errors
  }
}

export function loadMigrationState() {
  try {
    const raw = localStorage.getItem(MIGRATION_STATE_KEY)
    if (!raw) return { migratedMap: {}, failedItems: [], completed: false }
    const parsed = JSON.parse(raw)
    return {
      migratedMap: parsed?.migratedMap && typeof parsed.migratedMap === 'object' ? parsed.migratedMap : {},
      failedItems: Array.isArray(parsed?.failedItems) ? parsed.failedItems : [],
      completed: Boolean(parsed?.completed),
    }
  } catch {
    return { migratedMap: {}, failedItems: [], completed: false }
  }
}

export function saveMigrationState(state) {
  try {
    localStorage.setItem(MIGRATION_STATE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage errors
  }
}

export const SAMPLE_CAMPAIGN_FORM = {
  name: 'Monsoon Glow Vitamin C Launch',
  category: 'D2C Skincare & Beauty',
  description:
    'Lightweight 15% Vitamin C + Niacinamide daily serum formulated for humid Indian weather. Non-sticky finish designed for everyday sun-protection routines.',
  targetAudience:
    'Urban Millennials & Gen-Z (ages 20–32) in Metro & Tier-1 Indian cities interested in clean skincare and dermatologist-backed routines.',
  objective: 'Conversions',
  budgetInr: '450000',
  duration: '30 Days',
  creatorType: 'Micro',
  influencerFollowers: '25000',
  sponsored: 1,
  riskPreference: 'Balanced',
  instructions:
    'Prioritize Instagram Reels and YouTube Shorts with honest 7-day texture/wear tests. Include trackable coupon codes and avoid overly scripted studio ads.',
}

export const SAMPLE_ACTIVITY_ITEMS = [
  {
    id: 'sample-1',
    title: 'Summer Hydration Drop (Sample)',
    category: 'Health & Nutrition',
    budgetInr: 320000,
    objective: 'Awareness',
    creatorType: 'Micro',
    status: 'Sample Benchmark',
    timestampLabel: 'Demo template',
  },
  {
    id: 'sample-2',
    title: 'ANC Earbuds Festive Push (Sample)',
    category: 'Consumer Tech & Audio',
    budgetInr: 850000,
    objective: 'Conversions',
    creatorType: 'Mid-tier',
    status: 'Sample Benchmark',
    timestampLabel: 'Demo template',
  },
]
