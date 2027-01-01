import { useId, useMemo, useState } from 'react'
import { formatAIProviderLabel } from '../utils/api'
import { formatINR } from '../utils/storage'
import { ChevronDownIcon, NetworkIcon } from './Icons'

export default function IntelligenceNetworkPanel({
  activeCampaign = null,
  attachedPortfolio = null,
  backendStatus = 'idle',
  intelligenceOverview = null,
  defaultExpanded = false,
  contextLabel = 'System Architecture',
}) {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const [selectedNodeId, setSelectedNodeId] = useState('council')
  const [showTable, setShowTable] = useState(false)
  const titleId = useId()
  const descId = useId()

  const aiAnalysis = activeCampaign?.aiAnalysis || null
  const mlPred = activeCampaign?.mlPrediction || null
  const portfolio = attachedPortfolio || aiAnalysis?.portfolio_summary || null
  const contentIntel = aiAnalysis?.content_intelligence || null

  const nodes = useMemo(() => {
    const providerLabel = aiAnalysis
      ? formatAIProviderLabel(aiAnalysis.provider_used)
      : 'Gemini Primary / Groq Fallback'

    return [
      {
        id: 'neon',
        x: 68,
        y: 112,
        title: 'Neon PostgreSQL',
        role: 'State Store',
        accent: '#34D399',
        statusColor: '#6EE7B7',
        status: activeCampaign ? 'Synced' : backendStatus === 'connected' ? 'Ready' : 'Standby',
        metric: activeCampaign ? activeCampaign.name : 'No active brief selected',
        detail: activeCampaign
          ? `Campaign UUID ${activeCampaign.id.slice(0, 8)}… · Budget ${formatINR(activeCampaign.budgetInr)} · ${activeCampaign.objective}`
          : 'Persists campaign briefs, ML predictions, and AI Decision Council outputs.',
        inputs: 'User Campaign Brief',
        outputs: 'Zenodo V2 ML, InfluEmo, AI Council',
      },
      {
        id: 'ml',
        x: 245,
        y: 54,
        title: 'Zenodo V2 ML',
        role: 'Engagement Predictor',
        accent: '#22D3EE',
        statusColor: '#67E8F9',
        status: mlPred ? 'Computed' : 'Ready',
        metric: mlPred
          ? `${mlPred.predicted_likes.toLocaleString('en-IN')} likes · ${mlPred.predicted_comments.toLocaleString('en-IN')} comments`
          : '57,840 posts · 39,880 creators',
        detail: mlPred
          ? `Group-validated HistGradientBoosting (${mlPred.model_version || 'V2'}) for ${mlPred.inputs?.user_followers?.toLocaleString('en-IN')} followers.`
          : 'Predicts expected post likes & comments from follower count and sponsorship flag only.',
        inputs: 'Follower count + Sponsored (0/1)',
        outputs: '0-1 Optimizer, AI Council',
      },
      {
        id: 'influemo',
        x: 245,
        y: 170,
        title: 'InfluEmo Engine',
        role: 'Emotion & Resonance',
        accent: '#8B5CF6',
        statusColor: '#C4B5FD',
        status: contentIntel ? 'Scored' : intelligenceOverview ? 'Loaded' : 'Ready',
        metric: contentIntel
          ? `${contentIntel.resonance_score} / 100 (${contentIntel.matched_influemo_domain})`
          : '1,859,046 sequential tokens',
        detail: contentIntel
          ? `Objective Fit ${contentIntel.sub_scores?.objective_alignment}% · Domain Tone Similarity ${contentIntel.sub_scores?.domain_tone_similarity}%`
          : 'Plutchik 8-emotion lexical profile benchmarks across AI, Climate, Fashion, and Journalist corpora.',
        inputs: 'Brief copy + Category + Objective',
        outputs: 'AI Decision Council, Evidence Dossier',
      },
      {
        id: 'optimizer',
        x: 425,
        y: 54,
        title: 'Branch & Bound',
        role: 'Portfolio Solver',
        accent: '#34D399',
        statusColor: '#6EE7B7',
        status: portfolio?.primary_portfolio ? 'Solved' : 'Optional',
        metric: portfolio?.primary_portfolio
          ? `${portfolio.primary_portfolio.selected_count} creators · ${formatINR(portfolio.primary_portfolio.total_spend_inr)}`
          : 'Exact 0-1 constrained solver',
        detail: portfolio?.primary_portfolio
          ? `${portfolio.is_synthetic_demo ? 'Synthetic demo pricing' : 'User-quoted fees'} · Evaluated ${portfolio.constraints?.feasible_portfolios_evaluated ?? '—'} feasible combinations.`
          : 'Finds mathematically optimal creator allocation under strict INR budget and tier constraints.',
        inputs: 'Budget + Candidate Fees + Zenodo V2 ML',
        outputs: 'AI Decision Council, Evidence Dossier',
      },
      {
        id: 'council',
        x: 425,
        y: 170,
        title: 'AI Decision Council',
        role: '3-Member Synthesis',
        accent: '#A78BFA',
        statusColor: '#DDD6FE',
        status: aiAnalysis ? (aiAnalysis.fallback_used ? 'Groq Fallback' : 'Gemini Primary') : 'Standby',
        metric: aiAnalysis
          ? `${providerLabel} (${aiAnalysis.model_used})`
          : '3 independent AI perspectives',
        detail: aiAnalysis
          ? `Generated ${aiAnalysis.decision_council?.length || 3} perspectives grounded in verified ML & InfluEmo evidence.`
          : 'Explains verified numeric evidence without inventing reach, views, conversions, or ROI.',
        inputs: 'Neon Brief, Zenodo ML, InfluEmo, Optimizer',
        outputs: 'Evidence Dossier',
      },
      {
        id: 'reports',
        x: 602,
        y: 112,
        title: 'Evidence Dossier',
        role: 'Reports & Export',
        accent: '#FBBF24',
        statusColor: '#FDE68A',
        status: activeCampaign ? 'Exportable' : 'Workspace',
        metric: 'JSON · CSV · Print PDF',
        detail: 'Combines persisted Neon state, ML scope disclosures, InfluEmo metrics, and portfolio allocations.',
        inputs: 'Council + Optimizer + Corpus Metadata',
        outputs: 'Stakeholder Brief',
      },
    ]
  }, [activeCampaign, aiAnalysis, backendStatus, contentIntel, intelligenceOverview, mlPred, portfolio])

  const edges = [
    ['neon', 'ml'],
    ['neon', 'influemo'],
    ['ml', 'optimizer'],
    ['ml', 'council'],
    ['influemo', 'council'],
    ['optimizer', 'council'],
    ['optimizer', 'reports'],
    ['council', 'reports'],
  ]

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])
  const selectedNode = nodeMap.get(selectedNodeId) || nodes[0]

  return (
    <section
      aria-label="SpendWise AI Intelligence Network"
      className="sw-dark-card overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-500/40 bg-[#100D24] text-cyan-300">
            <NetworkIcon className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-white">
                Chromatic Intelligence Network
              </h2>
              <span className="rounded border border-violet-500/40 bg-violet-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-200">
                {contextLabel}
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Interactive provenance trace linking Neon PostgreSQL, Zenodo V2 ML, InfluEmo, Branch-and-Bound, and Gemini/Groq.
            </p>
          </div>
        </div>

        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-lg border border-[#2E2554] bg-[#100D24] px-3.5 py-1.5 text-xs font-semibold text-cyan-200 transition-colors hover:border-cyan-400/60 hover:text-white"
        >
          <span>{expanded ? 'Collapse Network' : 'Inspect Intelligence Network'}</span>
          <ChevronDownIcon
            className={`h-4 w-4 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {expanded && (
        <div className="sw-chart-reveal space-y-4 border-t border-[#2E2554] px-5 py-5">
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Interactive DAG SVG */}
            <div className="rounded-xl border border-[#2E2554] bg-[#100D24]/95 p-3 lg:col-span-8">
              <svg
                viewBox="0 0 670 224"
                className="h-auto w-full"
                role="img"
                aria-labelledby={`${titleId} ${descId}`}
              >
                <title id={titleId}>SpendWise AI Chromatic Intelligence Network DAG</title>
                <desc id={descId}>
                  Six interconnected nodes showing data flow from Neon PostgreSQL through Zenodo V2 ML, InfluEmo Engine, and Branch-and-Bound Optimizer into AI Decision Council and Evidence Dossier.
                </desc>

                <defs>
                  <marker
                    id="sw-arrow-dim"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#4C3F82" />
                  </marker>
                  <marker
                    id="sw-arrow-glow"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#22D3EE" />
                  </marker>
                </defs>

                {edges.map(([fromId, toId]) => {
                  const a = nodeMap.get(fromId)
                  const b = nodeMap.get(toId)
                  if (!a || !b) return null
                  const isConnected = selectedNodeId === fromId || selectedNodeId === toId
                  return (
                    <line
                      key={`${fromId}-${toId}`}
                      x1={a.x + 56}
                      y1={a.y}
                      x2={b.x - 58}
                      y2={b.y}
                      stroke={isConnected ? '#22D3EE' : '#3A2F6B'}
                      strokeWidth={isConnected ? 2.1 : 1.3}
                      markerEnd={isConnected ? 'url(#sw-arrow-glow)' : 'url(#sw-arrow-dim)'}
                    />
                  )
                })}

                {nodes.map((node) => {
                  const isSelected = node.id === selectedNodeId
                  return (
                    <g
                      key={node.id}
                      transform={`translate(${node.x - 56}, ${node.y - 28})`}
                      tabIndex={0}
                      role="button"
                      aria-pressed={isSelected}
                      aria-label={`${node.title} (${node.role}): ${node.status}. ${node.metric}`}
                      onClick={() => setSelectedNodeId(node.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setSelectedNodeId(node.id)
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      <rect
                        width="112"
                        height="56"
                        rx="10"
                        fill={isSelected ? '#251E4A' : '#161130'}
                        stroke={isSelected ? node.accent : '#2E2554'}
                        strokeWidth={isSelected ? 2 : 1.2}
                      />
                      <rect x="0" y="0" width="4.5" height="56" rx="2" fill={node.accent} />
                      <text x="12" y="20" className="fill-white text-[10px] font-semibold">
                        {node.title}
                      </text>
                      <text x="12" y="34" className="fill-slate-300 text-[8.5px]">
                        {node.role}
                      </text>
                      <text
                        x="12"
                        y="47"
                        fill={node.statusColor}
                        className="font-mono text-[8px] font-semibold"
                      >
                        {node.status}
                      </text>
                    </g>
                  )
                })}
              </svg>
            </div>

            {/* Live Node Telemetry Inspector */}
            <div className="flex flex-col justify-between rounded-xl border border-[#2E2554] bg-[#100D24] p-4 lg:col-span-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-cyan-300">
                    NODE TELEMETRY
                  </span>
                  <span
                    className="rounded border px-2 py-0.5 font-mono text-[10px] font-semibold"
                    style={{
                      borderColor: `${selectedNode.accent}66`,
                      color: selectedNode.statusColor,
                      backgroundColor: `${selectedNode.accent}1A`,
                    }}
                  >
                    {selectedNode.status}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-bold text-white">
                  {selectedNode.title}
                </h3>
                <p className="text-xs text-slate-300">{selectedNode.role}</p>

                <div className="mt-3 rounded-lg border border-[#2E2554] bg-[#1D1738] p-3">
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                    Observed Output
                  </span>
                  <p className="mt-1 font-mono text-xs font-semibold text-white">
                    {selectedNode.metric}
                  </p>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-300">
                  {selectedNode.detail}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#2E2554] pt-3 text-[11px]">
                <span className="text-slate-400">
                  In: <span className="text-slate-200">{selectedNode.inputs}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowTable((prev) => !prev)}
                  className="cursor-pointer font-semibold text-cyan-300 hover:text-cyan-200"
                >
                  {showTable ? 'Hide Matrix' : 'Table View'}
                </button>
              </div>
            </div>
          </div>

          {showTable && (
            <div className="overflow-x-auto rounded-xl border border-[#2E2554] bg-[#100D24] p-3">
              <table className="w-full min-w-[540px] text-left text-xs">
                <caption className="sr-only">SpendWise AI pipeline nodes, inputs, outputs, and current state</caption>
                <thead className="border-b border-[#2E2554] text-[11px] uppercase text-slate-400">
                  <tr>
                    <th scope="col" className="py-2 pr-4">Node</th>
                    <th scope="col" className="py-2 pr-4">Status</th>
                    <th scope="col" className="py-2 pr-4">Observed Output</th>
                    <th scope="col" className="py-2 pr-4">Feeds Into</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E2554]/80 text-slate-200">
                  {nodes.map((n) => (
                    <tr key={n.id}>
                      <td className="py-2.5 pr-4 font-semibold text-white">{n.title}</td>
                      <td className="py-2.5 pr-4 font-mono text-[11px]" style={{ color: n.statusColor }}>
                        {n.status}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-[11px]">{n.metric}</td>
                      <td className="py-2.5 pr-4 text-slate-300">{n.outputs}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
