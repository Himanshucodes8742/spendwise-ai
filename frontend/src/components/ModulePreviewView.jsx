import { ArrowRightIcon, SparklesIcon } from './Icons'
import { formatINR } from '../utils/storage'

const MODULE_META = {
  creators: {
    title: 'Creator Intelligence',
    badge: 'Phase 3 Module',
    description:
      'Discover, score, and vet Indian creators across Nano, Micro, Mid-tier, and Macro segments using audience authenticity and engagement consistency signals.',
    capabilities: [
      'Audience overlap and fake-follower screening',
      'Category-specific engagement rate benchmarks',
      'Historical Reels & Shorts view-through consistency',
    ],
  },
  council: {
    title: 'AI Decision Council',
    badge: 'Phase 3 Module',
    description:
      'Multi-agent strategy council where specialized AI personas (Growth Strategist, Risk Auditor, Brand Fit Lead) debate and refine your campaign plan.',
    capabilities: [
      'Objective-aligned budget trade-off critiques',
      'Risk guardrails tailored to Conservative / Balanced / Aggressive profiles',
      'Explainable rationale for every recommended creator slot',
    ],
  },
  simulator: {
    title: 'Campaign Simulator',
    badge: 'Phase 3 Module',
    description:
      'Run what-if scenarios before spending a rupee—compare Nano-heavy vs. Micro/Mid-tier mixes and test sensitivity to CPM fluctuations.',
    capabilities: [
      'Monte Carlo reach & conversion confidence intervals',
      'Budget reallocation sliders across creator tiers',
      'Downside vs. upside return modeling',
    ],
  },
  reports: {
    title: 'Executive Reports',
    badge: 'Phase 3 Module',
    description:
      'Export board-ready campaign strategy briefs, creator allocation sheets, and projected ROI summaries for marketing leadership.',
    capabilities: [
      'Structured PDF & CSV budget allocation exports',
      'Campaign comparison snapshots over time',
      'Shareable hackathon / stakeholder strategy briefs',
    ],
  },
}

export default function ModulePreviewView({
  moduleId,
  activeCampaign,
  onGoToBuilder,
  onGoToDashboard,
}) {
  const meta = MODULE_META[moduleId] || MODULE_META.creators

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          <SparklesIcon className="h-3.5 w-3.5" />
          <span>{meta.badge} · Coming Soon</span>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          {meta.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          {meta.description}
        </p>

        {activeCampaign && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Active Brief Ready for Integration
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {activeCampaign.name}{' '}
              <span className="font-normal text-slate-500">
                ({formatINR(activeCampaign.budgetInr)} · {activeCampaign.objective} ·{' '}
                {activeCampaign.creatorType})
              </span>
            </p>
          </div>
        )}

        <div className="mt-6">
          <h2 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Planned Capabilities
          </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-3">
            {meta.capabilities.map((item) => (
              <li
                key={item}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs leading-relaxed font-medium text-slate-700"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onGoToBuilder}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600"
          >
            <span>{activeCampaign ? 'Create Another Campaign' : 'Build a Campaign Brief'}</span>
            <ArrowRightIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onGoToDashboard}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Back to Dashboard
          </button>
        </div>
      </section>
    </div>
  )
}
