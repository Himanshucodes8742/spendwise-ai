import { useEffect, useMemo, useRef, useState } from 'react'
import { formatINR } from '../utils/storage'
import {
  BuilderIcon,
  CloseIcon,
  CommandIcon,
  CouncilIcon,
  CreatorsIcon,
  DashboardIcon,
  ReportsIcon,
  SimulatorIcon,
  StudioIcon,
} from './Icons'

const NAVIGATION_COMMANDS = [
  { id: 'nav:dashboard', label: 'Dashboard', hint: 'Chromatic Intelligence command & Neon ledger', tab: 'dashboard', icon: DashboardIcon },
  { id: 'nav:builder', label: 'Campaign Builder', hint: 'Create or edit a campaign brief', tab: 'builder', icon: BuilderIcon },
  { id: 'nav:creators', label: 'Content Intelligence', hint: '8-emotion Plutchik radar & Zenodo V2', tab: 'creators', icon: CreatorsIcon },
  { id: 'nav:whatif', label: 'What-if Studio', hint: 'Dual-track Scenario A vs B sandbox', tab: 'whatif', icon: StudioIcon },
  { id: 'nav:simulator', label: 'Portfolio Simulator', hint: 'Exact 0-1 Branch-and-Bound allocation', tab: 'simulator', icon: SimulatorIcon },
  { id: 'nav:council', label: 'AI Decision Council', hint: 'Three-member Gemini / Groq council', tab: 'council', icon: CouncilIcon },
  { id: 'nav:reports', label: 'Reports & Export', hint: 'Executive dossier & CSV/PDF export', tab: 'reports', icon: ReportsIcon },
]

export default function CommandPaletteModal({
  open,
  onClose,
  campaigns = [],
  onSelectTab,
  onSelectCampaign,
  onNewCampaign,
}) {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef(null)

  useEffect(() => {
    if (!open) return
    setQuery('')
    setSelectedIndex(0)
    const timer = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(timer)
  }, [open])

  const items = useMemo(() => {
    const q = query.trim().toLowerCase()
    const navItems = NAVIGATION_COMMANDS.map((n) => ({
      ...n,
      kind: 'module',
      action: () => onSelectTab(n.tab),
    }))
    const actionItems = [
      {
        id: 'act:new-campaign',
        kind: 'action',
        label: 'New Campaign Brief',
        hint: 'Open blank Campaign Builder',
        icon: BuilderIcon,
        action: onNewCampaign,
      },
    ]
    const campaignItems = campaigns.map((c) => ({
      id: `camp:${c.id}`,
      kind: 'campaign',
      label: c.name,
      hint: `${c.category} · ${c.objective} · ${formatINR(c.budgetInr)}`,
      icon: ReportsIcon,
      action: () => onSelectCampaign(c.id),
    }))

    const all = [...actionItems, ...navItems, ...campaignItems]
    if (!q) return all
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.hint.toLowerCase().includes(q)
    )
  }, [campaigns, onNewCampaign, onSelectCampaign, onSelectTab, query])

  useEffect(() => {
    if (!open) return
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((idx) => (items.length ? (idx + 1) % items.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((idx) =>
          items.length ? (idx - 1 + items.length) % items.length : 0
        )
      } else if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault()
        items[selectedIndex].action()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [items, onClose, open, selectedIndex])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#100D24]/70 px-4 pt-20 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="command-palette-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#2E2554] bg-[#1D1738] text-slate-100 shadow-2xl"
        style={{ overscrollBehavior: 'contain' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-[#2E2554] px-4 py-3">
          <CommandIcon className="h-4 w-4 shrink-0 text-violet-400" />
          <label htmlFor="command-palette-input" id="command-palette-title" className="sr-only">
            Jump to workspace module or campaign
          </label>
          <input
            ref={inputRef}
            id="command-palette-input"
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSelectedIndex(0)
            }}
            placeholder="Jump to module, campaign, or action…"
            className="w-full bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command menu"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-[#100D24] hover:text-white"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2" style={{ overscrollBehavior: 'contain' }}>
          {items.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-slate-400">
              No matching views or Neon campaigns found.
            </p>
          ) : (
            <ul role="listbox" aria-label="Workspace commands">
              {items.map((item, idx) => {
                const Icon = item.icon
                const active = idx === selectedIndex
                return (
                  <li key={item.id} role="option" aria-selected={active}>
                    <button
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => {
                        item.action()
                        onClose()
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                        active
                          ? 'bg-violet-600/30 text-white ring-1 ring-violet-400/40'
                          : 'text-slate-200 hover:bg-[#100D24]/60'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? 'text-cyan-300' : 'text-slate-400'
                          }`}
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">
                            {item.label}
                          </span>
                          <span className="block truncate text-xs text-slate-400">
                            {item.hint}
                          </span>
                        </span>
                      </span>
                      <span className="shrink-0 rounded border border-[#2E2554] bg-[#100D24] px-1.5 py-0.5 font-mono text-[10px] text-cyan-300 capitalize">
                        {item.kind}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#2E2554] bg-[#100D24] px-4 py-2 text-[11px] text-slate-400">
          <span>↑↓ Navigate · ↵ Open · Esc Close</span>
          <span className="font-mono text-violet-300">⌘K</span>
        </div>
      </div>
    </div>
  )
}
