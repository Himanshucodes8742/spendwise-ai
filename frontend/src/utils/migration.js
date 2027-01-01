import {
  createCampaign,
  saveCampaignPrediction,
  validatePredictionInputs,
} from './api'
import {
  loadCampaigns,
  loadMigrationState,
  saveCampaignUiPref,
  saveMigrationState,
} from './storage'

function fingerprint(item) {
  const name = String(item.campaign_name ?? item.name ?? '').trim().toLowerCase()
  const objective = String(item.objective ?? '').trim().toLowerCase()
  const budget = Math.round(Number(item.budget_inr ?? item.budgetInr) || 0)
  const desc = String(item.product_description ?? item.description ?? '')
    .trim()
    .toLowerCase()
    .slice(0, 120)
  return `${name}|${objective}|${budget}|${desc}`
}

function validateForBackend(localItem) {
  const name = String(localItem.name ?? '').trim()
  const objective = String(localItem.objective ?? '').trim()
  const description = String(localItem.description ?? '').trim()
  const targetAudience = String(localItem.targetAudience ?? '').trim()
  const budget = Number(localItem.budgetInr)

  if (name.length < 3) return 'Campaign name is shorter than 3 characters.'
  if (objective.length < 2) return 'Campaign objective is missing.'
  if (description.length < 5) return 'Product description is shorter than 5 characters.'
  if (targetAudience.length < 3) return 'Target audience is missing.'
  if (!Number.isFinite(budget) || budget <= 0) return 'Budget must be greater than 0.'
  return null
}

let activeMigrationPromise = null

/**
 * Safely migrate legacy localStorage campaigns into Neon PostgreSQL once,
 * preserving original localStorage data and preventing duplicate inserts
 * (including under React StrictMode double-effect mounts).
 */
export async function migrateLocalCampaignsToNeon(existingRemoteCampaigns) {
  if (activeMigrationPromise) {
    return activeMigrationPromise
  }

  activeMigrationPromise = _runMigration(existingRemoteCampaigns).finally(() => {
    activeMigrationPromise = null
  })
  return activeMigrationPromise
}

async function _runMigration(existingRemoteCampaigns) {
  const localCampaigns = loadCampaigns()
  const state = loadMigrationState()

  if (localCampaigns.length === 0) {
    if (!state.completed) {
      saveMigrationState({ ...state, completed: true, failedItems: [] })
    }
    return { migratedCount: 0, failedItems: [], migratedMap: state.migratedMap }
  }

  const remoteByFingerprint = new Map()
  for (const remote of existingRemoteCampaigns) {
    remoteByFingerprint.set(fingerprint(remote), remote.id)
  }

  const migratedMap = { ...state.migratedMap }
  const failedItems = []
  let migratedCount = 0

  for (const localItem of localCampaigns) {
    const localId = String(localItem.id || '')
    if (!localId) continue

    if (migratedMap[localId]) {
      continue
    }

    const fp = fingerprint(localItem)
    const existingId = remoteByFingerprint.get(fp)
    if (existingId) {
      migratedMap[localId] = existingId
      continue
    }

    const validationError = validateForBackend(localItem)
    if (validationError) {
      failedItems.push({
        localId,
        name: localItem.name || 'Unnamed campaign',
        reason: validationError,
      })
      continue
    }

    try {
      const created = await createCampaign(localItem)
      migratedMap[localId] = created.id
      remoteByFingerprint.set(fp, created.id)
      migratedCount += 1

      const followers =
        localItem.influencerFollowers !== undefined && localItem.influencerFollowers !== ''
          ? Number(localItem.influencerFollowers)
          : localItem.mlPrediction?.inputs?.user_followers
      const sponsored =
        localItem.sponsored === 0 || localItem.sponsored === 1
          ? localItem.sponsored
          : localItem.mlPrediction?.inputs?.sponsored

      if (followers !== undefined || sponsored !== undefined) {
        saveCampaignUiPref(created.id, {
          influencerFollowers: followers ?? 25000,
          sponsored: sponsored ?? 1,
        })
      }

      if (localItem.mlPrediction) {
        const predCheck = validatePredictionInputs(followers ?? 25000, sponsored ?? 1)
        if (predCheck.valid) {
          try {
            await saveCampaignPrediction(created.id, {
              userFollowers: predCheck.payload.user_followers,
              sponsored: predCheck.payload.sponsored,
            })
          } catch {
            // Campaign migrated safely; optional prediction backfill can be re-run later
          }
        }
      }
    } catch (err) {
      failedItems.push({
        localId,
        name: localItem.name || 'Unnamed campaign',
        reason:
          err instanceof Error
            ? err.message
            : 'Failed to migrate campaign to Neon.',
      })
    }
  }

  const nextState = {
    migratedMap,
    failedItems,
    completed: failedItems.length === 0,
  }
  saveMigrationState(nextState)

  return { migratedCount, failedItems, migratedMap }
}
