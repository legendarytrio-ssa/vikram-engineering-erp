import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  ClipboardList,
  FilePlus2,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";

import Header from "../components/landing/Header";
import LostBidModal from "../components/LostBidModal";
import {
  EmptyState,
  LoadingChip,
  SearchField,
  TenderDrawer,
  TenderTable,
} from "../components/SalesPrimitives";
import { statusLabel } from "../components/salesStatus";
import useSalesWorkspace from "../hooks/useSalesWorkspace";

export default function TenderDirectory() {
  const {
    tenders,
    tendersLoading,
    loadError,
    isRefreshing,
    activeTender,
    busyKey,
    poFileSelections,
    lostBidTender,
    lostBidError,
    setActiveTenderId,
    refresh,
    handleDownloadFile,
    handleAddTenderFile,
    handleDeleteTenderFile,
    handlePoFileChange,
    handleSendToCEO,
    openLostBidModal,
    cancelLostBid,
    confirmLostBid,
  } = useSalesWorkspace();

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");

  const statusCounts = useMemo(() => {
    const counts = { ALL: tenders.length };

    tenders.forEach((tender) => {
      const key = tender.status || "PENDING";
      counts[key] = (counts[key] || 0) + 1;
    });

    return counts;
  }, [tenders]);

  const filteredTenders = useMemo(() => {
    const term = query.trim().toLowerCase();

    return tenders.filter((tender) => {
      if (status !== "ALL" && (tender.status || "PENDING") !== status) return false;
      if (!term) return true;

      return (
        (tender.title || "").toLowerCase().includes(term) ||
        (tender.code || "").toLowerCase().includes(term) ||
        (tender.client?.name || "").toLowerCase().includes(term)
      );
    });
  }, [tenders, query, status]);

  const chips = [
    { key: "ALL", label: "All tenders" },
    ...Object.entries(statusCounts)
      .filter(([key]) => key !== "ALL")
      .map(([key, count]) => ({ key, label: statusLabel(key), count })),
  ];

  return (
    <main className="relative min-h-screen overflow-hidden bg-zinc-950 text-zinc-100">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-48 left-1/2 h-[520px] w-[840px] -translate-x-1/2 rounded-full bg-emerald-500/[0.06] blur-[130px]" />
        <div className="absolute inset-0 [background-image:linear-gradient(rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 py-7 sm:px-8 lg:px-10">
        <Header eyebrow="TENDER DIRECTORY" />

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/sales"
            className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 transition hover:text-zinc-200"
          >
            <ArrowLeft size={16} /> Back to Tender Desk
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={refresh}
              disabled={isRefreshing}
              title="Refresh tender directory"
              className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-2.5 text-zinc-400 transition hover:border-zinc-700 hover:text-white disabled:opacity-50"
            >
              <RefreshCw size={15} className={isRefreshing ? "animate-spin" : ""} />
            </button>

            <Link
              to="/sales/tenders/new"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-500"
            >
              <Plus size={16} />
              Add Tender
            </Link>
          </div>
        </div>

        <section className="mt-6 border-b border-zinc-800 pb-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-400">
            Bid register
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Tender Directory
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
            Search every tender, open its documents, upload a winning PO, or record a
            lost bid from one table.
          </p>
        </section>

        {loadError && (
          <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/5 px-4 py-3">
            <div className="flex items-center gap-2.5 text-sm text-rose-300">
              <AlertTriangle size={16} />
              Couldn't load tenders. Check your connection and try again.
            </div>
            <button
              type="button"
              onClick={refresh}
              className="shrink-0 rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/10"
            >
              Retry
            </button>
          </div>
        )}

        <section className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search title, client, or code…"
          />

          <div className="flex flex-wrap items-center gap-1.5">
            {chips.map((chip) => {
              const isActive = status === chip.key;

              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setStatus(chip.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                    isActive
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                  }`}
                >
                  {chip.label}
                  <span
                    className={`tabular-nums ${
                      isActive ? "text-emerald-400/70" : "text-zinc-600"
                    }`}
                  >
                    {chip.count ?? statusCounts[chip.key] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-zinc-200">All tender records</h2>
            {tendersLoading ? (
              <LoadingChip label="Loading tenders…" />
            ) : (
              <span className="text-xs tabular-nums text-zinc-500">
                {filteredTenders.length} of {tenders.length}
              </span>
            )}
          </div>

          {!tendersLoading && tenders.length === 0 ? (
            <EmptyState
              icon={<ClipboardList size={21} />}
              tone="bg-emerald-500/10 text-emerald-400"
              title="No tenders yet"
              description="Add your first tender and it will appear in this directory."
              action={
                <Link
                  to="/sales/tenders/new"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
                >
                  <FilePlus2 size={14} />
                  Add Tender
                </Link>
              }
            />
          ) : !tendersLoading && filteredTenders.length === 0 ? (
            <EmptyState
              icon={<X size={20} />}
              tone="bg-zinc-800 text-zinc-400"
              title="No matching tenders"
              description="Try a different search term or clear the status filter."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setStatus("ALL");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-zinc-100"
                >
                  <X size={13} />
                  Clear filters
                </button>
              }
            />
          ) : (
            <TenderTable
              tenders={filteredTenders}
              loading={tendersLoading}
              onOpen={setActiveTenderId}
              onLostBid={openLostBidModal}
            />
          )}
        </section>

        <div className="mt-8 flex flex-wrap gap-3 border-t border-zinc-800 pt-5">
          <Link
            to="/sales/projects"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 transition hover:text-emerald-300"
          >
            Project Directory <ArrowUpRight size={13} />
          </Link>
          <Link
            to="/sales/clients"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 transition hover:text-sky-300"
          >
            Client Directory <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>

      <TenderDrawer
        tender={activeTender}
        selectedFiles={poFileSelections[activeTender?._id] || []}
        busyKey={busyKey}
        onClose={() => setActiveTenderId(null)}
        onPoFileChange={handlePoFileChange}
        onSendToCEO={handleSendToCEO}
        onLostBid={openLostBidModal}
        onAddTenderFile={handleAddTenderFile}
        onDownloadFile={handleDownloadFile}
        onDeleteTenderFile={handleDeleteTenderFile}
      />

      <LostBidModal
        tender={lostBidTender}
        queuedPoCount={poFileSelections[lostBidTender?._id]?.length || 0}
        submitting={busyKey === `reject-${lostBidTender?._id}`}
        error={lostBidError}
        onCancel={cancelLostBid}
        onConfirm={confirmLostBid}
      />
    </main>
  );
}
