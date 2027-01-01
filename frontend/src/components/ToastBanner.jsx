import { CheckCircleIcon, CloseIcon, SparklesIcon } from './Icons'

export default function ToastBanner({ toast, onDismiss }) {
  if (!toast) return null

  const toneStyles =
    toast.tone === 'error'
      ? 'border-rose-400/50 bg-[#1D1738] text-rose-200'
      : toast.tone === 'ai'
        ? 'border-violet-400/50 bg-[#1D1738] text-violet-100'
        : 'border-emerald-400/50 bg-[#1D1738] text-emerald-100'

  const iconTone =
    toast.tone === 'error'
      ? 'text-rose-400'
      : toast.tone === 'ai'
        ? 'text-violet-400'
        : 'text-emerald-400'

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed right-4 bottom-4 z-50 max-w-sm"
    >
      <div
        className={`sw-enter flex items-start gap-3 rounded-xl border px-4 py-3 text-xs shadow-2xl ${toneStyles}`}
      >
        <span className={`mt-0.5 shrink-0 ${iconTone}`}>
          {toast.tone === 'ai' ? (
            <SparklesIcon className="h-4 w-4" />
          ) : (
            <CheckCircleIcon className="h-4 w-4" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-white">{toast.title}</p>
          {toast.detail && (
            <p className="mt-0.5 text-[11px] text-slate-300">{toast.detail}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <CloseIcon className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
