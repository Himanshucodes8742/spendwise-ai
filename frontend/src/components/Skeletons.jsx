export function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-busy="true" aria-label="Loading dashboard">
      <span className="sr-only">Loading Chromatic Intelligence dashboard…</span>
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="sw-dark-hero h-44 animate-pulse p-6 lg:col-span-8" />
        <div className="sw-dark-card h-44 animate-pulse p-6 lg:col-span-4" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="sw-panel p-5">
            <div className="h-3.5 w-28 animate-pulse rounded bg-violet-100" />
            <div className="mt-4 h-7 w-32 animate-pulse rounded bg-violet-100" />
            <div className="mt-2 h-3 w-36 animate-pulse rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="sw-panel p-6">
        <div className="h-5 w-48 animate-pulse rounded bg-violet-100" />
        <div className="mt-4 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-[#F0ECF9]" />
          ))}
        </div>
      </div>
    </div>
  )
}

export function SummarySkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6" role="status" aria-busy="true" aria-label="Loading campaign summary">
      <span className="sr-only">Loading campaign summary from Neon PostgreSQL…</span>
      <div className="sw-dark-hero h-36 animate-pulse p-6" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="sw-panel p-6 lg:col-span-7">
          <div className="h-5 w-44 animate-pulse rounded bg-violet-100" />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-[#F0ECF9]" />
            ))}
          </div>
        </div>
        <div className="sw-panel p-6 lg:col-span-5">
          <div className="h-5 w-36 animate-pulse rounded bg-violet-100" />
          <div className="mt-4 h-28 animate-pulse rounded-xl bg-[#1D1738]/15" />
          <div className="mt-4 h-24 animate-pulse rounded-xl bg-[#F0ECF9]" />
        </div>
      </div>
    </div>
  )
}

export function CouncilSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6" role="status" aria-busy="true" aria-label="Loading AI Decision Council">
      <span className="sr-only">Loading AI Decision Council…</span>
      <div className="sw-dark-hero h-36 animate-pulse p-6" />
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="sw-panel space-y-3 p-5">
            <div className="h-8 animate-pulse rounded-lg bg-[#1D1738]/15" />
            <div className="h-24 animate-pulse rounded-lg bg-[#F0ECF9]" />
            <div className="h-16 animate-pulse rounded-lg bg-[#F0ECF9]" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function ViewFallbackSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6" role="status" aria-busy="true" aria-label="Loading view">
      <span className="sr-only">Loading workspace view…</span>
      <div className="sw-dark-hero h-32 animate-pulse p-6" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="sw-panel h-72 animate-pulse bg-white p-6" />
        <div className="sw-panel h-72 animate-pulse bg-white p-6" />
      </div>
    </div>
  )
}
