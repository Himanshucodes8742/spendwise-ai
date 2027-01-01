import { useEffect, useRef } from 'react'
import {
  BuilderIcon,
  CloseIcon,
  CommandIcon,
  CouncilIcon,
  CreatorsIcon,
  DashboardIcon,
  LogoMark,
  ReportsIcon,
  SimulatorIcon,
  StudioIcon,
} from './Icons'

export const NAV_GROUPS = [
  {
    heading: 'Strategy Flow',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: DashboardIcon, accent: 'text-cyan-400' },
      { id: 'builder', label: 'Campaign Builder', icon: BuilderIcon, accent: 'text-emerald-400' },
    ],
  },
  {
    heading: 'Intelligence Engines',
    items: [
      { id: 'creators', label: 'Content Intelligence', icon: CreatorsIcon, accent: 'text-violet-400' },
      { id: 'whatif', label: 'What-if Studio', icon: StudioIcon, accent: 'text-cyan-400' },
      { id: 'simulator', label: 'Portfolio Simulator', icon: SimulatorIcon, accent: 'text-emerald-400' },
      { id: 'council', label: 'AI Decision Council', icon: CouncilIcon, accent: 'text-violet-400' },
      { id: 'reports', label: 'Reports', icon: ReportsIcon, accent: 'text-amber-400' },
    ],
  },
]

export default function Sidebar({
  activeTab,
  onSelectTab,
  hasActiveCampaign,
  activeCampaignName,
  onOpenSummary,
  onOpenCommandPalette,
  backendStatus,
  onCheckBackend,
  mobileOpen,
  onCloseMobile,
}) {
  const closeBtnRef = useRef(null)

  useEffect(() => {
    if (!mobileOpen) return
    const timer = requestAnimationFrame(() => closeBtnRef.current?.focus())
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseMobile?.()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      cancelAnimationFrame(timer)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [mobileOpen, onCloseMobile])

  const renderContent = (isMobile = false) => (
    <div
      className="flex h-full flex-col text-slate-200"
      style={{
        background:
          'radial-gradient(320px circle at 20% 0%, rgba(139, 92, 246, 0.22), transparent 60%), radial-gradient(280px circle at 85% 95%, rgba(34, 211, 238, 0.14), transparent 60%), #100D24',
      }}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#2E2554] px-4 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <LogoMark className="h-9 w-9 shrink-0 shadow-lg shadow-violet-950/60" />
          <div className="min-w-0">
            <span className="block truncate text-sm font-bold tracking-tight text-white">
              SpendWise AI
            </span>
            <p className="truncate font-mono text-[10px] font-medium text-cyan-300/90">
              Chromatic Intelligence
            </p>
          </div>
        </div>
        {isMobile && (
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation drawer"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-300 hover:bg-[#1D1738] hover:text-white"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Quick Command Trigger */}
      <div className="px-3 pt-3.5">
        <button
          type="button"
          onClick={() => {
            onOpenCommandPalette?.()
            onCloseMobile?.()
          }}
          className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#2E2554] bg-[#1D1738]/90 px-3 py-2 text-xs text-slate-200 transition-colors hover:border-violet-500/60 hover:text-white"
        >
          <span className="flex items-center gap-2">
            <CommandIcon className="h-3.5 w-3.5 text-violet-400" />
            <span>Command Menu…</span>
          </span>
          <kbd className="rounded border border-[#2E2554] bg-[#100D24] px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Workspace navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.heading}>
            <p className="px-2.5 pb-1.5 text-[11px] font-semibold tracking-wide text-slate-400">
              {group.heading}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon
                const isActive = activeTab === item.id

                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      onSelectTab(item.id)
                      onCloseMobile?.()
                    }}
                    className={`group relative flex min-h-[40px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition-all duration-150 ${
                      isActive
                        ? 'bg-gradient-to-r from-violet-600/30 via-[#1D1738] to-cyan-500/15 text-white ring-1 ring-violet-400/50'
                        : 'text-slate-300 hover:bg-[#1D1738]/75 hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r bg-gradient-to-b from-violet-400 to-cyan-400"
                      />
                    )}
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        isActive ? item.accent : 'text-slate-400 group-hover:text-slate-200'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}

        {hasActiveCampaign && (
          <div>
            <p className="px-2.5 pb-1.5 text-[11px] font-semibold tracking-wide text-slate-400">
              Active Brief
            </p>
            <button
              type="button"
              aria-current={activeTab === 'summary' ? 'page' : undefined}
              onClick={() => {
                onOpenSummary()
                onCloseMobile?.()
              }}
              className={`relative flex min-h-[40px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors ${
                activeTab === 'summary'
                  ? 'bg-gradient-to-r from-emerald-500/25 to-[#1D1738] text-white ring-1 ring-emerald-400/45'
                  : 'text-slate-200 hover:bg-[#1D1738]/75 hover:text-white'
              }`}
            >
              {activeTab === 'summary' && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-1 rounded-r bg-emerald-400"
                />
              )}
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
                <span className="truncate">{activeCampaignName || 'Campaign Summary'}</span>
              </span>
            </button>
          </div>
        )}
      </nav>

      {/* Footer / API Health Check */}
      <div className="border-t border-[#2E2554] p-3">
        <div className="rounded-xl border border-[#2E2554] bg-[#1D1738]/90 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-200">FastAPI Engine</span>
            <span className="flex items-center gap-1.5 text-[11px] font-medium" aria-live="polite">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  backendStatus === 'connected'
                    ? 'bg-emerald-400'
                    : backendStatus === 'error'
                      ? 'bg-rose-400'
                      : backendStatus === 'loading'
                        ? 'bg-amber-400'
                        : 'bg-slate-500'
                }`}
              />
              <span
                className={
                  backendStatus === 'connected'
                    ? 'text-emerald-300'
                    : backendStatus === 'error'
                      ? 'text-rose-300'
                      : 'text-slate-300'
                }
              >
                {backendStatus === 'connected'
                  ? 'Connected'
                  : backendStatus === 'error'
                    ? 'Offline'
                    : backendStatus === 'loading'
                      ? 'Checking…'
                      : 'Idle'}
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={onCheckBackend}
            disabled={backendStatus === 'loading'}
            className="mt-2.5 min-h-[34px] w-full cursor-pointer rounded-lg border border-[#2E2554] bg-[#100D24] px-2.5 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:border-violet-500/60 hover:bg-[#161130] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {backendStatus === 'loading' ? 'Checking /health…' : 'Verify Backend Health'}
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <aside className="no-print hidden w-64 shrink-0 border-r border-[#2E2554] lg:block">
        <div className="sticky top-0 h-screen">{renderContent(false)}</div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation"
        >
          <div
            className="fixed inset-0 bg-[#100D24]/75 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside
            className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl"
            style={{ overscrollBehavior: 'contain' }}
          >
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  )
}
