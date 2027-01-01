import { useCallback, useEffect, useState } from 'react'
import AIDecisionCouncilView from './components/AIDecisionCouncilView'
import CampaignBuilderView from './components/CampaignBuilderView'
import CampaignSummaryView from './components/CampaignSummaryView'
import ContentIntelligenceView from './components/ContentIntelligenceView'
import DashboardView from './components/DashboardView'
import { BuilderIcon, MenuIcon } from './components/Icons'
import PortfolioSimulatorView from './components/PortfolioSimulatorView'
import ReportsView from './components/ReportsView'
import Sidebar from './components/Sidebar'
import {
  checkBackendHealth,
  createCampaign,
  deleteCampaign,
  getCampaignById,
  getCampaigns,
  isValidUuid,
  normalizeCampaignRecord,
  saveCampaignAnalysis,
  saveCampaignPrediction,
  updateCampaign,
} from './utils/api'
import { migrateLocalCampaignsToNeon } from './utils/migration'
import {
  loadActiveCampaignId,
  loadCampaignUiPrefs,
  removeCampaignUiPref,
  saveActiveCampaignId,
  saveCampaignUiPref,
} from './utils/storage'

const SCREEN_TITLES = {
  dashboard: 'Dashboard',
  builder: 'Campaign Builder',
  summary: 'Campaign Summary',
  creators: 'Content Intelligence',
  council: 'AI Decision Council',
  simulator: 'Portfolio Simulator',
  reports: 'Reports',
}

export default function App() {
  const [campaigns, setCampaigns] = useState([])
  const [loadingCampaigns, setLoadingCampaigns] = useState(true)
  const [campaignsError, setCampaignsError] = useState('')

  const [activeCampaignId, setActiveCampaignId] = useState(() => {
    const savedId = loadActiveCampaignId()
    return isValidUuid(savedId) ? savedId : null
  })
  const [activeCampaignDetail, setActiveCampaignDetail] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [detailError, setDetailError] = useState('')

  const [activeTab, setActiveTab] = useState('dashboard')
  const [editingCampaign, setEditingCampaign] = useState(null)
  const [savingCampaign, setSavingCampaign] = useState(false)
  const [saveCampaignError, setSaveCampaignError] = useState('')
  const [deletingCampaignId, setDeletingCampaignId] = useState(null)

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [backendStatus, setBackendStatus] = useState('idle')
  const [aiAnalysisLoading, setAiAnalysisLoading] = useState(false)
  const [aiAnalysisError, setAiAnalysisError] = useState('')
  const [attachedPortfolio, setAttachedPortfolio] = useState(null)
  const [migrationNotice, setMigrationNotice] = useState(null)

  const activeCampaignSummary =
    campaigns.find((c) => c.id === activeCampaignId) || campaigns[0] || null
  const activeCampaign =
    activeCampaignDetail &&
    activeCampaignSummary &&
    activeCampaignDetail.id === activeCampaignSummary.id
      ? activeCampaignDetail
      : activeCampaignSummary

  const fetchCampaignDetail = useCallback(async (campaignId) => {
    if (!campaignId) {
      setActiveCampaignDetail(null)
      setDetailError('')
      return null
    }
    if (!isValidUuid(campaignId)) {
      setActiveCampaignDetail(null)
      setDetailError('Invalid campaign ID format.')
      return null
    }

    setLoadingDetail(true)
    setDetailError('')
    try {
      const record = await getCampaignById(campaignId)
      const uiPrefs = loadCampaignUiPrefs()
      const normalized = normalizeCampaignRecord(record, uiPrefs[record.id])
      setActiveCampaignDetail(normalized)
      setCampaigns((prev) =>
        prev.map((c) => (c.id === normalized.id ? { ...c, ...normalized } : c))
      )
      return normalized
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to load campaign details.'
      setDetailError(msg)
      if (err?.status === 404 || err?.status === 400) {
        setActiveCampaignDetail(null)
      }
      return null
    } finally {
      setLoadingDetail(false)
    }
  }, [])

  const bootstrapFromNeon = useCallback(async () => {
    setLoadingCampaigns(true)
    setCampaignsError('')

    try {
      let rawList = await getCampaigns()
      const migrationResult = await migrateLocalCampaignsToNeon(rawList)

      if (migrationResult.migratedCount > 0) {
        rawList = await getCampaigns()
      }
      if (migrationResult.migratedCount > 0 || migrationResult.failedItems.length > 0) {
        setMigrationNotice(migrationResult)
      }

      const uiPrefs = loadCampaignUiPrefs()
      const normalizedList = rawList.map((r) =>
        normalizeCampaignRecord(r, uiPrefs[r.id])
      )
      setCampaigns(normalizedList)

      const storedActiveId = loadActiveCampaignId()
      const remappedId =
        storedActiveId && migrationResult.migratedMap[storedActiveId]
          ? migrationResult.migratedMap[storedActiveId]
          : storedActiveId

      let targetId = null
      if (remappedId && normalizedList.some((c) => c.id === remappedId)) {
        targetId = remappedId
      } else if (normalizedList.length > 0) {
        targetId = normalizedList[0].id
      }

      setActiveCampaignId(targetId)
      saveActiveCampaignId(targetId)

      if (targetId) {
        await fetchCampaignDetail(targetId)
      } else {
        setActiveCampaignDetail(null)
      }
    } catch (err) {
      setCampaignsError(
        err instanceof Error
          ? err.message
          : 'Failed to load campaigns from Neon PostgreSQL.'
      )
    } finally {
      setLoadingCampaigns(false)
    }
  }, [fetchCampaignDetail])

  useEffect(() => {
    bootstrapFromNeon()
  }, [bootstrapFromNeon])

  async function handleCheckBackend() {
    setBackendStatus('loading')
    try {
      await checkBackendHealth()
      setBackendStatus('connected')
    } catch {
      setBackendStatus('error')
    }
  }

  async function handleRunAndSavePrediction(campaignId, userFollowers, sponsored) {
    setAiAnalysisError('')
    saveCampaignUiPref(campaignId, {
      influencerFollowers: userFollowers,
      sponsored,
    })
    await saveCampaignPrediction(campaignId, { userFollowers, sponsored })
    await fetchCampaignDetail(campaignId)
  }

  async function handleAnalyzeCampaign(campaign) {
    if (!campaign || aiAnalysisLoading) return
    setAiAnalysisLoading(true)
    setAiAnalysisError('')

    try {
      const followers =
        campaign.influencerFollowers !== undefined &&
        campaign.influencerFollowers !== ''
          ? Number(campaign.influencerFollowers)
          : 25000
      const sponsored =
        campaign.sponsored === 0 || campaign.sponsored === 1
          ? campaign.sponsored
          : 1

      saveCampaignUiPref(campaign.id, {
        influencerFollowers: followers,
        sponsored,
      })

      const matchingPredictionId =
        campaign.mlPrediction?.id &&
        isValidUuid(campaign.mlPrediction.id) &&
        campaign.mlPrediction.inputs?.user_followers === followers &&
        campaign.mlPrediction.inputs?.sponsored === sponsored
          ? campaign.mlPrediction.id
          : null

      await saveCampaignAnalysis(campaign.id, {
        userFollowers: followers,
        sponsored,
        mlPredictionId: matchingPredictionId,
        portfolioSummary: attachedPortfolio,
      })

      await fetchCampaignDetail(campaign.id)
    } catch (err) {
      setAiAnalysisError(
        err instanceof Error
          ? err.message
          : 'Failed to run AI campaign analysis.'
      )
    } finally {
      setAiAnalysisLoading(false)
    }
  }

  function handleStartNewCampaign() {
    setAiAnalysisError('')
    setSaveCampaignError('')
    setEditingCampaign(null)
    setActiveTab('builder')
  }

  function handleEditActiveCampaign() {
    if (activeCampaign) {
      setAiAnalysisError('')
      setSaveCampaignError('')
      setEditingCampaign(activeCampaign)
      setActiveTab('builder')
    }
  }

  async function handleSaveCampaign(campaignData) {
    if (savingCampaign) return
    setSavingCampaign(true)
    setSaveCampaignError('')
    setAiAnalysisError('')

    try {
      let savedRecord
      if (editingCampaign?.id && isValidUuid(editingCampaign.id)) {
        savedRecord = await updateCampaign(editingCampaign.id, campaignData)
      } else {
        savedRecord = await createCampaign(campaignData)
      }

      saveCampaignUiPref(savedRecord.id, {
        influencerFollowers: campaignData.influencerFollowers,
        sponsored: campaignData.sponsored,
      })

      if (campaignData.mlPrediction) {
        try {
          await saveCampaignPrediction(savedRecord.id, {
            userFollowers: campaignData.influencerFollowers,
            sponsored: campaignData.sponsored,
          })
        } catch {
          // Campaign saved in Neon; prediction can be refreshed in Summary
        }
      }

      const detail = await fetchCampaignDetail(savedRecord.id)
      const uiPrefs = loadCampaignUiPrefs()
      const normalized =
        detail || normalizeCampaignRecord(savedRecord, uiPrefs[savedRecord.id])

      setCampaigns((prev) => {
        const exists = prev.some((c) => c.id === normalized.id)
        return exists
          ? prev.map((c) => (c.id === normalized.id ? normalized : c))
          : [normalized, ...prev]
      })

      setActiveCampaignId(normalized.id)
      saveActiveCampaignId(normalized.id)
      setEditingCampaign(null)
      setActiveTab('summary')
    } catch (err) {
      setSaveCampaignError(
        err instanceof Error
          ? err.message
          : 'Failed to save campaign to Neon PostgreSQL.'
      )
    } finally {
      setSavingCampaign(false)
    }
  }

  async function handleViewCampaign(campaignId) {
    setAiAnalysisError('')
    setActiveCampaignId(campaignId)
    saveActiveCampaignId(campaignId)
    setActiveTab('summary')
    await fetchCampaignDetail(campaignId)
  }

  async function handleDeleteCampaign(campaignId) {
    if (!campaignId || deletingCampaignId) return
    setDeletingCampaignId(campaignId)
    setCampaignsError('')
    setDetailError('')

    try {
      await deleteCampaign(campaignId)
      removeCampaignUiPref(campaignId)

      const remaining = campaigns.filter((c) => c.id !== campaignId)
      const nextActiveId =
        activeCampaignId === campaignId ? remaining[0]?.id || null : activeCampaignId

      setCampaigns(remaining)

      if (activeCampaignId === campaignId) {
        setActiveCampaignId(nextActiveId)
        saveActiveCampaignId(nextActiveId)
        setActiveCampaignDetail(null)
        if (nextActiveId) {
          await fetchCampaignDetail(nextActiveId)
        }
        if (activeTab === 'summary' || activeTab === 'council') {
          setActiveTab('dashboard')
        }
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to delete campaign.'
      if (activeTab === 'summary') {
        setDetailError(msg)
      } else {
        setCampaignsError(msg)
      }
    } finally {
      setDeletingCampaignId(null)
    }
  }

  function handleSelectTab(tabId) {
    setAiAnalysisError('')
    setSaveCampaignError('')
    if (tabId === 'builder') {
      setEditingCampaign(null)
    }
    setActiveTab(tabId)
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        hasActiveCampaign={Boolean(activeCampaign)}
        onOpenSummary={() => {
          setActiveTab('summary')
          if (activeCampaignId) {
            fetchCampaignDetail(activeCampaignId)
          }
        }}
        backendStatus={backendStatus}
        onCheckBackend={handleCheckBackend}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                aria-label="Open navigation menu"
              >
                <MenuIcon className="h-5 w-5" />
              </button>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                  {SCREEN_TITLES[activeTab] || 'SpendWise AI'}
                </h2>
                <p className="hidden text-xs text-slate-500 sm:block">
                  SpendWise AI · Influencer Campaign Strategy &amp; Budget Planning
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {activeTab !== 'builder' && (
                <button
                  type="button"
                  onClick={handleStartNewCampaign}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-600 sm:text-sm"
                >
                  <BuilderIcon className="h-4 w-4" />
                  <span>New Campaign</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {activeTab === 'dashboard' && (
            <DashboardView
              campaigns={campaigns}
              activeCampaign={activeCampaign}
              loadingCampaigns={loadingCampaigns}
              campaignsError={campaignsError}
              onRetryLoad={bootstrapFromNeon}
              onCreateCampaign={handleStartNewCampaign}
              onViewCampaign={handleViewCampaign}
              onDeleteCampaign={handleDeleteCampaign}
              deletingCampaignId={deletingCampaignId}
              migrationNotice={migrationNotice}
              onDismissMigrationNotice={() => setMigrationNotice(null)}
            />
          )}

          {activeTab === 'builder' && (
            <CampaignBuilderView
              initialCampaign={editingCampaign}
              onSubmitCampaign={handleSaveCampaign}
              onCancel={() => setActiveTab('dashboard')}
              saving={savingCampaign}
              saveError={saveCampaignError}
            />
          )}

          {activeTab === 'summary' && (
            <CampaignSummaryView
              campaign={activeCampaign}
              loading={loadingDetail}
              loadError={detailError}
              onRetryLoad={() =>
                activeCampaignId
                  ? fetchCampaignDetail(activeCampaignId)
                  : bootstrapFromNeon()
              }
              onEditCampaign={handleEditActiveCampaign}
              onCreateNew={handleStartNewCampaign}
              onBackToDashboard={() => setActiveTab('dashboard')}
              onRunAndSavePrediction={handleRunAndSavePrediction}
              onAnalyzeCampaign={handleAnalyzeCampaign}
              aiAnalysisLoading={aiAnalysisLoading}
              aiAnalysisError={aiAnalysisError}
              onOpenDecisionCouncil={() => setActiveTab('council')}
              onDeleteCampaign={handleDeleteCampaign}
              deleting={deletingCampaignId === activeCampaign?.id}
            />
          )}

          {activeTab === 'council' && (
            <AIDecisionCouncilView
              activeCampaign={activeCampaign}
              attachedPortfolio={attachedPortfolio}
              loadingCampaign={loadingDetail}
              loadError={detailError}
              onRetryLoad={() =>
                activeCampaignId
                  ? fetchCampaignDetail(activeCampaignId)
                  : bootstrapFromNeon()
              }
              loading={aiAnalysisLoading}
              error={aiAnalysisError}
              onRunCouncil={handleAnalyzeCampaign}
              onGoToBuilder={handleStartNewCampaign}
              onGoToSummary={() => setActiveTab('summary')}
              onGoToSimulator={() => setActiveTab('simulator')}
            />
          )}

          {activeTab === 'creators' && (
            <ContentIntelligenceView activeCampaign={activeCampaign} />
          )}

          {activeTab === 'simulator' && (
            <PortfolioSimulatorView
              activeCampaign={activeCampaign}
              attachedPortfolio={attachedPortfolio}
              onAttachPortfolioToCouncil={(portfolio) => {
                setAttachedPortfolio(portfolio)
                setActiveTab('council')
              }}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              activeCampaign={activeCampaign}
              campaigns={campaigns}
              attachedPortfolio={attachedPortfolio}
              onOpenCampaignSummary={() => setActiveTab('summary')}
            />
          )}
        </main>
      </div>
    </div>
  )
}
