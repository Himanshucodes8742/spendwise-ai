import {
  BuilderIcon,
  CouncilIcon,
  CreatorsIcon,
  DashboardIcon,
  LogoMark,
  ReportsIcon,
  SimulatorIcon,
} from './Icons'

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: DashboardIcon, status: 'live' },
  { id: 'builder', label: 'Campaign Builder', icon: BuilderIcon, status: 'live' },
  { id: 'creators', label: 'Content Intelligence', icon: CreatorsIcon, status: 'live' },
  { id: 'simulator', label: 'Portfolio Simulator', icon: SimulatorIcon, status: 'live' },
  { id: 'council', label: 'AI Decision Council', icon: CouncilIcon, status: 'live' },
  { id: 'reports', label: 'Reports', icon: ReportsIcon, status: 'live' },
]

export default function Sidebar({
  activeTab,
  onSelectTab,
  hasActiveCampaign,
  onOpenSummary,
  backendStatus,
  onCheckBackend,
  mobileOpen,
  onCloseMobile,
}) {
  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B1120] text-slate-300">
      {/* Brand Header */}
      <div className="flex items-center gap-3 border-b border-slate-800/80 px-5 py-5">
        <LogoMark className="h-9 w-9 shrink-0" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-base font-semibold tracking-tight text-white">
              SpendWise AI
            </span>
          </div>
          <p className="truncate text-[11px] font-medium text-slate-400">
            Autonomous Strategist
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Main Navigation">
        <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id)
                onCloseMobile?.()
              }}
              className={`group flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                isActive
                  ? 'bg-indigo-600/15 text-white ring-1 ring-indigo-500/30'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 shrink-0 transition ${
                    isActive
                      ? 'text-indigo-400'
                      : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                />
                <span>{item.label}</span>
              </span>

              {item.status === 'soon' && (
                <span className="shrink-0 whitespace-nowrap rounded-md bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                  Phase 3
                </span>
              )}
            </button>
          )
        })}

        {hasActiveCampaign && (
          <div className="pt-4">
            <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Active Brief
            </p>
            <button
              type="button"
              onClick={() => {
                onOpenSummary()
                onCloseMobile?.()
              }}
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                activeTab === 'summary'
                  ? 'bg-indigo-600/15 text-white ring-1 ring-indigo-500/30'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span>Campaign Summary</span>
              </span>
            </button>
          </div>
        )}
      </nav>

      {/* Footer / API Health Check */}
      <div className="border-t border-slate-800/80 p-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">FastAPI Backend</span>
            <span className="flex items-center gap-1.5 text-[11px] font-medium">
              <span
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
                    ? 'text-emerald-400'
                    : backendStatus === 'error'
                      ? 'text-rose-400'
                      : 'text-slate-400'
                }
              >
                {backendStatus === 'connected'
                  ? 'Connected'
                  : backendStatus === 'error'
                    ? 'Offline'
                    : backendStatus === 'loading'
                      ? 'Checking'
                      : 'Idle'}
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={onCheckBackend}
            disabled={backendStatus === 'loading'}
            className="mt-2.5 w-full cursor-pointer rounded-lg border border-slate-700/80 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700/80 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {backendStatus === 'loading' ? 'Checking /health...' : 'Test /health Endpoint'}
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  )
}
