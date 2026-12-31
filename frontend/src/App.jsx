import { useState } from 'react'
import AIDecisionCouncilView from './components/AIDecisionCouncilView'
import CampaignBuilderView from './components/CampaignBuilderView'
import CampaignSummaryView from './components/CampaignSummaryView'
import DashboardView from './components/DashboardView'
import { BuilderIcon, MenuIcon } from './components/Icons'
import ModulePreviewView from './components/ModulePreviewView'
import Sidebar, { NAV_ITEMS } from './components/Sidebar'
import {
  analyzeCampaignWithAI,
  checkBackendHealth,
  predictEngagement,
} from './utils/api'
import {
  loadActiveCampaignId,
  loadCampaigns,
  saveActiveCampaignId,
  saveCampaigns,
} from './utils/storage'

const SCREEN_TITLES = {
  dashboard: 'Dashboard',
  builder: 'Campaign Builder',
  summary: 'Campaign Summary',
  creators: 'Creator Intelligence',
  council: 'AI Decision Council',
  simulator: 'Campaign Simulator',
  reports: 'Reports',
}

export default function App() {
  const [campaigns, setCampaigns] = useState(() => loadCampaigns())
  const [activeCampaignId, setActiveCampaignId] = useState(() => {
    const saved = loadCampaigns()
    const savedId = loadActiveCampaignId()
    if (savedId && saved.some((c) => c.id === savedId)) {
      return savedId
    }
    return saved[0]?.id || null
  })

  const [activeTab, setActiveTab] = useState('dashboard')
  const [editingCampaign, setEditingCampaign] = useState(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [backendStatus, setBackendStatus] = useState('idle')
  const [aiAnalysisLoading, setAiAnalysisLoading] = useState(false)
  const [aiAnalysisError, setAiAnalysisError] = useState('')

  const activeCampaign =
    campaigns.find((c) => c.id === activeCampaignId) || campaigns[0] || null

  async function handleCheckBackend() {
    setBackendStatus('loading')
    try {
      await checkBackendHealth()
      setBackendStatus('connected')
    } catch {
      setBackendStatus('error')
    }
  }

  function handleUpdateCampaignPrediction(campaignId, mlPrediction) {
    setAiAnalysisError('')
    setCampaigns((prev) => {
      const next = prev.map((c) => {
        if (c.id !== campaignId) return c
        const staleContext =
          c.aiAnalysis &&
          (c.aiAnalysis.ml_context?.user_followers !== mlPrediction.inputs?.user_followers ||
            c.aiAnalysis.ml_context?.sponsored !== mlPrediction.inputs?.sponsored)
        return {
          ...c,
          mlPrediction,
          aiAnalysis: staleContext ? null : c.aiAnalysis,
        }
      })
      saveCampaigns(next)
      return next
    })
  }

  async function handleAnalyzeCampaign(campaign) {
    if (!campaign) return
    setAiAnalysisLoading(true)
    setAiAnalysisError('')

    try {
      const followers =
        campaign.influencerFollowers !== undefined && campaign.influencerFollowers !== ''
          ? Number(campaign.influencerFollowers)
          : 25000
      const sponsored =
        campaign.sponsored === 0 || campaign.sponsored === 1 ? campaign.sponsored : 1

      let mlPrediction = campaign.mlPrediction
      const inputsChanged =
        !mlPrediction ||
        mlPrediction.inputs?.user_followers !== followers ||
        mlPrediction.inputs?.sponsored !== sponsored

      if (inputsChanged) {
        mlPrediction = await predictEngagement({
          userFollowers: followers,
          sponsored,
        })
      }

      const aiAnalysis = await analyzeCampaignWithAI(campaign, mlPrediction)

      setCampaigns((prev) => {
        const next = prev.map((c) =>
          c.id === campaign.id ? { ...c, mlPrediction, aiAnalysis } : c
        )
        saveCampaigns(next)
        return next
      })
    } catch (err) {
      setAiAnalysisError(
        err instanceof Error
          ? err.message
          : 'Failed to analyze campaign with Gemini.'
      )
    } finally {
      setAiAnalysisLoading(false)
    }
  }

  function handleStartNewCampaign() {
    setAiAnalysisError('')
    setEditingCampaign(null)
    setActiveTab('builder')
  }

  function handleEditActiveCampaign() {
    if (activeCampaign) {
      setAiAnalysisError('')
      setEditingCampaign(activeCampaign)
      setActiveTab('builder')
    }
  }

  function handleSaveCampaign(campaignData) {
    setAiAnalysisError('')
    setCampaigns((prev) => {
      const exists = prev.some((c) => c.id === campaignData.id)
      const next = exists
        ? prev.map((c) => (c.id === campaignData.id ? campaignData : c))
        : [campaignData, ...prev]
      saveCampaigns(next)
      return next
    })
    setActiveCampaignId(campaignData.id)
    saveActiveCampaignId(campaignData.id)
    setEditingCampaign(null)
    setActiveTab('summary')
  }

  function handleViewCampaign(campaignId) {
    setAiAnalysisError('')
    setActiveCampaignId(campaignId)
    saveActiveCampaignId(campaignId)
    setActiveTab('summary')
  }

  function handleSelectTab(tabId) {
    setAiAnalysisError('')
    if (tabId === 'builder') {
      setEditingCampaign(null)
    }
    setActiveTab(tabId)
  }

  const isPreviewModule = NAV_ITEMS.some(
    (item) => item.id === activeTab && item.status === 'soon'
  )

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        hasActiveCampaign={Boolean(activeCampaign)}
        onOpenSummary={() => setActiveTab('summary')}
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
              onCreateCampaign={handleStartNewCampaign}
              onViewCampaign={handleViewCampaign}
            />
          )}

          {activeTab === 'builder' && (
            <CampaignBuilderView
              initialCampaign={editingCampaign}
              onSubmitCampaign={handleSaveCampaign}
              onCancel={() => setActiveTab('dashboard')}
            />
          )}

          {activeTab === 'summary' && (
            <CampaignSummaryView
              campaign={activeCampaign}
              onEditCampaign={handleEditActiveCampaign}
              onCreateNew={handleStartNewCampaign}
              onBackToDashboard={() => setActiveTab('dashboard')}
              onUpdateCampaignPrediction={handleUpdateCampaignPrediction}
              onAnalyzeCampaign={handleAnalyzeCampaign}
              aiAnalysisLoading={aiAnalysisLoading}
              aiAnalysisError={aiAnalysisError}
              onOpenDecisionCouncil={() => setActiveTab('council')}
            />
          )}

          {activeTab === 'council' && (
            <AIDecisionCouncilView
              activeCampaign={activeCampaign}
              loading={aiAnalysisLoading}
              error={aiAnalysisError}
              onRunCouncil={handleAnalyzeCampaign}
              onGoToBuilder={handleStartNewCampaign}
              onGoToSummary={() => setActiveTab('summary')}
            />
          )}

          {isPreviewModule && (
            <ModulePreviewView
              moduleId={activeTab}
              activeCampaign={activeCampaign}
              onGoToBuilder={handleStartNewCampaign}
              onGoToDashboard={() => setActiveTab('dashboard')}
            />
          )}
        </main>
      </div>
    </div>
  )
}
