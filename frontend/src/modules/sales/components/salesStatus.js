export const STATUS_STYLES = {
  PENDING: "border-zinc-700/70 bg-zinc-800/70 text-zinc-300",
  APPLIED: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  PO_ISSUED: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  CEO_APPROVED: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  LIVE: "border-teal-500/30 bg-teal-500/10 text-teal-300",
  REJECTED: "border-rose-500/25 bg-rose-500/[0.08] text-rose-300",
};

export const STATUS_DOTS = {
  PENDING: "bg-zinc-400",
  APPLIED: "bg-sky-400",
  PO_ISSUED: "bg-amber-400",
  CEO_APPROVED: "bg-emerald-400",
  LIVE: "bg-teal-400",
  REJECTED: "bg-rose-400",
};

export const statusLabel = (status) =>
  (status || "PENDING").replace(/_/g, " ");
