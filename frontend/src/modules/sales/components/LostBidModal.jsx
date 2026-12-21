import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Loader2,
  X,
  XCircle,
} from "lucide-react";

/** Confirmation dialog for marking an APPLIED tender as a lost bid. */
export default function LostBidModal({
  tender,
  queuedPoCount = 0,
  submitting = false,
  error = "",
  onCancel,
  onConfirm,
}) {
  if (!tender) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lost-bid-title"
    >
      <div
        className="overlay-in absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={() => {
          if (!submitting) onCancel();
        }}
        aria-hidden
      />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl shadow-black/60">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-20 left-1/2 h-36 w-72 -translate-x-1/2 rounded-full bg-rose-500/15 blur-3xl"
        />

        <div className="relative p-6">
          <div className="flex items-start justify-between gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-rose-500/25 bg-rose-500/10 text-rose-400">
              <XCircle size={22} />
            </span>

            <button
              type="button"
              onClick={onCancel}
              disabled={submitting}
              aria-label="Close confirmation"
              className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-2 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100 disabled:opacity-40"
            >
              <X size={15} />
            </button>
          </div>

          <h2 id="lost-bid-title" className="mt-4 text-lg font-semibold tracking-tight text-white">
            Mark this bid as lost?
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-zinc-400">
            This tender will leave <span className="text-zinc-200">Winning bids (awaiting PO)</span> and move to{" "}
            <span className="text-rose-300">REJECTED</span> status.
          </p>

          <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
            <p className="line-clamp-2 text-sm font-semibold text-zinc-100">
              {tender.title || "Untitled tender"}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                {tender.code}
              </span>
              <span className="inline-flex items-center gap-1 truncate">
                <Building2 size={12} className="shrink-0 text-zinc-500" />
                {tender.client?.name || "Unknown client"}
              </span>
            </div>

            <div className="mt-3.5 flex items-center gap-2 border-t border-zinc-800/80 pt-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-sky-300">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                APPLIED
              </span>
              <ArrowRight size={13} className="text-zinc-600" />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-rose-300">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                REJECTED
              </span>
            </div>
          </div>

          {queuedPoCount > 0 && (
            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-3.5 py-2.5 text-xs leading-5 text-amber-300">
              <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-400" />
              <span>
                {queuedPoCount} selected PO {queuedPoCount === 1 ? "file" : "files"} will be discarded and not
                uploaded.
              </span>
            </div>
          )}

          {error && (
            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-5 text-rose-300">
              <AlertTriangle size={14} className="mt-0.5 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onCancel}
              disabled={submitting}
              className="rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 py-2.5 text-sm font-semibold text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-white disabled:opacity-40"
            >
              Keep Bid
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-950/40 transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Marking as lost…
                </>
              ) : (
                <>
                  <XCircle size={15} />
                  Confirm Lost Bid
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
