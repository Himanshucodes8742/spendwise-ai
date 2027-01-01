import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import CommandPaletteModal from './components/CommandPaletteModal'
import DashboardView from './components/DashboardView'
import { BuilderIcon, ChevronDownIcon, CommandIcon, MenuIcon } from './components/Icons'
import Sidebar from './components/Sidebar'
import { ViewFallbackSkeleton } from './components/Skeletons'
import ToastBanner from './components/ToastBanner'
import {
  checkBackendHealth,
  createCampaign,
  deleteCampaign,
  getCampaignById,
  getCampaigns,
  getIntelligenceOverview,
  isValidUuid,
  normalizeCampaignRecord,
  saveCampaignAnalysis,
  saveCampaignPrediction,
  updateCampaign,
} from './utils/api'
import { migrateLocalCampaignsToNeon } from './utils/migration'
import {
  formatINR,
  loadActiveCampaignId,
  loadCampaignUiPrefs,
  removeCampaignUiPref,
  saveActiveCampaignId,
  saveCampaignUiPref,
} from './utils/storage'

const CampaignBuilderView = lazy(() => import('./components/CampaignBuilderView'))
const CampaignSummaryView = lazy(() => import('./components/CampaignSummaryView'))
const ContentIntelligenceView = lazy(() => import('./components/ContentIntelligenceView'))
const WhatIfStudioView = lazy(() => import('./components/WhatIfStudioView'))
const PortfolioSimulatorView = lazy(() => import('./components/PortfolioSimulatorView'))
const AIDecisionCouncilView = lazy(() => import('./components/AIDecisionCouncilView'))
const ReportsView = lazy(() => import('./components/ReportsView'))

const SCREEN_TITLES = {
  dashboard: 'Dashboard',
  builder: 'Campaign Builder',
  summary: 'Campaign Summary',
  creators: 'Content Intelligence',
  whatif: 'What-if Studio',
  council: 'AI Decision Council',
  simulator: 'Portfolio Simulator',
  reports: 'Reports',
}

const VALID_TABS = new Set(Object.keys(SCREEN_TITLES))

function readInitialTabFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search)
    const tab = params.get('tab')
    return tab && VALID_TABS.has(tab) ? tab : 'dashboard'
  } catch {
    return 'dashboard'
  }
}

export default function App() {
  const [campaigns, setCampaigns] = useState([])
  const [loadingCampaigns, setLoadingCampaigns] = useState(true)
  const [campaignsError, setCampaignsError] = useState('')

  const [activeCampaignId, setActiveCampaignId] = useState(() => {
    try {
      const urlCampaign = new URLSearchParams(window.location.search).get('campaign')
      if (isValidUuid(urlCampaign)) return urlCampaign
    } catch {}
    const savedId = loadActiveCampaignId()
    return isValidUuid(savedId) ? savedId : null
  })
  const [activeCampaignDetail, setActiveCampaignDetail] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [detailError, setDetailError] = useState('')

  const [activeTab, setActiveTab] = useState(readInitialTabFromUrl)
  const [editingCampaign, setEditingCampaign] = useState(null)
  const [prefillScenario, setPrefillScenario] = useState(null)
  const [savingCampaign, setSavingCampaign] = useState(false)
  const [saveCampaignError, setSaveCampaignError] = useState('')
  const [deletingCampaignId, setDeletingCampaignId] = useState(null)

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [backendStatus, setBackendStatus] = useState('idle')
  const [aiAnalysisLoading, setAiAnalysisLoading] = useState(false)
  const [aiAnalysisError, setAiAnalysisError] = useState('')
  const [attachedPortfolio, setAttachedPortfolio] = useState(null)
  const [migrationNotice, setMigrationNotice] = useState(null)

  const [intelligenceOverview, setIntelligenceOverview] = useState(null)
  const [overviewLoading, setOverviewLoading] = useState(false)
  const [overviewError, setOverviewError] = useState('')

  const [toast, setToast] = useState(null)
  const toastTimerRef = useRef(null)

  const showToast = useCallback((title, detail = '', tone = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToast({ title, detail, tone })
    toastTimerRef.current = setTimeout(() => setToast(null), 4000)
  }, [])

  const activeCampaignSummary =
    campaigns.find((c) => c.id === activeCampaignId) || campaigns[0] || null
  const activeCampaign =
    activeCampaignDetail &&
    activeCampaignSummary &&
    activeCampaignDetail.id === activeCampaignSummary.id
      ? activeCampaignDetail
      : activeCampaignSummary

  useEffect(() => {
    try {
      const url = new URL(window.location.href)
      url.searchParams.set('tab', activeTab)
      if (activeCampaignId && isValidUuid(activeCampaignId)) {
        url.searchParams.set('campaign', activeCampaignId)
      } else {
        url.searchParams.delete('campaign')
      }
      window.history.replaceState({}, '', url.toString())
    } catch {}
  }, [activeCampaignId, activeTab])

  useEffect(() => {
    function onPopState() {
      setActiveTab(readInitialTabFromUrl())
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    function onGlobalKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onGlobalKeyDown)
    return () => window.removeEventListener('keydown', onGlobalKeyDown)
  }, [])

  const loadSharedOverview = useCallback(async () => {
    setOverviewLoading(true)
    setOverviewError('')
    try {
      const data = await getIntelligenceOverview()
      setIntelligenceOverview(data)
    } catch (err) {
      setOverviewError(
        err instanceof Error ? err.message : 'Failed to load intelligence overview.'
      )
    } finally {
      setOverviewLoading(false)
    }
  }, [])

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
      setBackendStatus('connected')

      const storedActiveId = activeCampaignId || loadActiveCampaignId()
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
  }, [activeCampaignId, fetchCampaignDetail])

  useEffect(() => {
    bootstrapFromNeon()
    loadSharedOverview()
  }, [bootstrapFromNeon, loadSharedOverview])

  async function handleCheckBackend() {
    setBackendStatus('loading')
    try {
      await checkBackendHealth()
      setBackendStatus('connected')
      showToast('Backend Connected', 'FastAPI /health endpoint responded OK.')
    } catch {
      setBackendStatus('error')
      showToast('Backend Offline', 'Start uvicorn on port 8000.', 'error')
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
    showToast('ML Prediction Saved', 'Persisted to Neon PostgreSQL.')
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
      showToast('AI Decision Council Convened', 'Analysis & perspectives saved to Neon.', 'ai')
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
    setPrefillScenario(null)
    setActiveTab('builder')
  }

  function handleEditActiveCampaign() {
    if (activeCampaign) {
      setAiAnalysisError('')
      setSaveCampaignError('')
      setPrefillScenario(null)
      setEditingCampaign(activeCampaign)
      setActiveTab('builder')
    }
  }

  function handleApplyScenarioToBuilder(scenario) {
    setAiAnalysisError('')
    setSaveCampaignError('')
    setEditingCampaign(null)
    setPrefillScenario(scenario)
    setActiveTab('builder')
    showToast('Scenario Loaded', `${scenario.label} copied into Campaign Builder.`, 'ai')
  }

  async function handleSaveCampaign(campaignData) {
    if (savingCampaign) return
    setSavingCampaign(true)
    setSaveCampaignError('')
    setAiAnalysisError('')

    const isUpdate = Boolean(editingCampaign?.id && isValidUuid(editingCampaign.id))

    try {
      let savedRecord
      if (isUpdate) {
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
        } catch {}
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
      setPrefillScenario(null)
      setActiveTab('summary')
      showToast(
        isUpdate ? 'Campaign Updated' : 'Campaign Saved',
        `${normalized.name} persisted in Neon PostgreSQL.`
      )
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

  async function handleSwitchCampaign(campaignId) {
    setAiAnalysisError('')
    setActiveCampaignId(campaignId)
    saveActiveCampaignId(campaignId)
    await fetchCampaignDetail(campaignId)
  }

  async function handleViewCampaign(campaignId) {
    setActiveTab('summary')
    await handleSwitchCampaign(campaignId)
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
      showToast('Campaign Deleted', 'Removed from Neon PostgreSQL.')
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
    <div className="flex min-h-screen bg-[#F7F5FC] text-[#100D24]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        hasActiveCampaign={Boolean(activeCampaign)}
        activeCampaignName={activeCampaign?.name}
        onOpenSummary={() => {
          setActiveTab('summary')
          if (activeCampaignId) {
            fetchCampaignDetail(activeCampaignId)
          }
        }}
        onOpenCommandPalette={() => setCommandOpen(true)}
        backendStatus={backendStatus}
        onCheckBackend={handleCheckBackend}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Frosted Lavender Mist Workspace Header */}
        <header className="no-print sticky top-0 z-30 border-b border-[#E4DDF4] bg-[#F7F5FC]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg border border-[#E4DDF4] bg-white text-[#100D24] hover:bg-violet-50 lg:hidden"
                aria-label="Open navigation menu"
              >
                <MenuIcon className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#100D24] sm:text-base">
                  {SCREEN_TITLES[activeTab] || 'SpendWise AI'}
                </p>
                <p className="hidden truncate text-xs text-[#5D567C] sm:block">
                  SpendWise AI · Chromatic Intelligence Workspace
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {campaigns.length > 0 && (
                <div className="relative hidden md:block">
                  <label htmlFor="header-campaign-switcher" className="sr-only">
                    Active campaign brief
                  </label>
                  <select
                    id="header-campaign-switcher"
                    value={activeCampaign?.id || ''}
                    onChange={(e) => handleSwitchCampaign(e.target.value)}
                    className="max-w-[230px] cursor-pointer appearance-none rounded-lg border border-[#E4DDF4] bg-white py-1.5 pr-8 pl-3 text-xs font-semibold text-[#100D24] hover:border-violet-400"
                  >
                    {campaigns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({formatINR(c.budgetInr)})
                      </option>
                    ))}
                  </select>
                  <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#5D567C]" />
                </div>
              )}

              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                aria-label="Open quick jump command menu"
                className="hidden min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E4DDF4] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#474166] hover:border-violet-400 sm:inline-flex"
              >
                <CommandIcon className="h-3.5 w-3.5 text-violet-600" />
                <span className="font-mono text-[11px]">⌘K</span>
              </button>

              {activeTab !== 'builder' && (
                <button
                  type="button"
                  onClick={handleStartNewCampaign}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#100D24] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-700 sm:text-sm"
                >
                  <BuilderIcon className="h-4 w-4 text-cyan-300" />
                  <span>New Campaign</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Content */}
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 focus:outline-none sm:px-6 sm:py-8 lg:px-8"
        >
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
              backendStatus={backendStatus}
              intelligenceOverview={intelligenceOverview}
              onNavigateTab={handleSelectTab}
            />
          )}

          {activeTab !== 'dashboard' && (
            <Suspense fallback={<ViewFallbackSkeleton />}>
              {activeTab === 'builder' && (
                <CampaignBuilderView
                  initialCampaign={editingCampaign}
                  prefillScenario={prefillScenario}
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
                  backendStatus={backendStatus}
                  intelligenceOverview={intelligenceOverview}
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
                  backendStatus={backendStatus}
                  intelligenceOverview={intelligenceOverview}
                />
              )}

              {activeTab === 'creators' && (
                <ContentIntelligenceView
                  activeCampaign={activeCampaign}
                  sharedOverview={intelligenceOverview}
                  sharedOverviewLoading={overviewLoading}
                  sharedOverviewError={overviewError}
                  onRetryOverview={loadSharedOverview}
                />
              )}

              {activeTab === 'whatif' && (
                <WhatIfStudioView
                  activeCampaign={activeCampaign}
                  onApplyScenarioToBuilder={handleApplyScenarioToBuilder}
                />
              )}

              {activeTab === 'simulator' && (
                <PortfolioSimulatorView
                  activeCampaign={activeCampaign}
                  attachedPortfolio={attachedPortfolio}
                  onAttachPortfolioToCouncil={(portfolio) => {
                    setAttachedPortfolio(portfolio)
                    setActiveTab('council')
                    showToast('Portfolio Attached', 'Sent to AI Decision Council.', 'ai')
                  }}
                />
              )}

              {activeTab === 'reports' && (
                <ReportsView
                  activeCampaign={activeCampaign}
                  campaigns={campaigns}
                  attachedPortfolio={attachedPortfolio}
                  onOpenCampaignSummary={() => setActiveTab('summary')}
                  sharedOverview={intelligenceOverview}
                  sharedOverviewError={overviewError}
                  onRetryOverview={loadSharedOverview}
                  onToast={showToast}
                />
              )}
            </Suspense>
          )}
        </main>
      </div>

      <CommandPaletteModal
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        campaigns={campaigns}
        onSelectTab={handleSelectTab}
        onSelectCampaign={handleViewCampaign}
        onNewCampaign={handleStartNewCampaign}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}
