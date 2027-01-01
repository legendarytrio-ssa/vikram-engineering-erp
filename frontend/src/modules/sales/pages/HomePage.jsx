import { useMemo } from "react";
import { Link } from "react-router-dom";

import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  ClipboardList,
  FilePlus2,
  FolderKanban,
  Plus,
  RefreshCw,
  Sparkles,
  Users,
  ArrowLeft
} from "lucide-react";

import Header from "../components/landing/Header";
import CeoAccessLink from "../components/CeoAccessLink";
import Metric from "../components/landing/Metric";
import useSalesWorkspace from "../hooks/useSalesWorkspace";

export default function HomePage() {
  const {
    tenders,
    clients,
    projects,
    tendersLoading,
    clientsLoading,
    projectsLoading,
    loadError,
    isRefreshing,
    refresh,
  } = useSalesWorkspace();

  const statusCounts = useMemo(() => {
    const counts = {};

    tenders.forEach((tender) => {
      const key = tender.status || "PENDING";
      counts[key] = (counts[key] || 0) + 1;
    });

    return counts;
  }, [tenders]);

  const clientTypeBreakdown = useMemo(
    () =>
      clients.reduce(
        (counts, client) => {
          if (client.type === "GOVT") counts.govt += 1;
          else if (client.type === "PVT") counts.pvt += 1;
          else if (client.type === "MAIN_CONTRACTOR") counts.contractor += 1;
          return counts;
        },
        { govt: 0, pvt: 0, contractor: 0 },
      ),
    [clients],
  );

  return (
    <main className="relative min-h-screen overflow-clip bg-zinc-950 text-zinc-100">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-48 left-1/2 h-[520px] w-[840px] -translate-x-1/2 rounded-full bg-emerald-500/[0.07] blur-[130px]" />
        <div className="absolute inset-0 [background-image:linear-gradient(rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]" />
      </div>

      <Header eyebrow="OVERVIEW" />

      <div className="relative mx-auto max-w-6xl px-5 py-7 sm:px-8 lg:px-10">

        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 px-3.5 py-2 text-xs font-semibold text-zinc-400 transition hover:border-zinc-700 hover:bg-zinc-900 hover:text-zinc-100"
          >
            <ArrowLeft size={14} />
            Back to Departments
          </Link>
        </div>
        
        <section className="grid gap-10 pb-14 pt-12 md:grid-cols-[1.25fr_0.75fr] md:items-end md:pt-20">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1.5 text-xs font-medium text-zinc-300 backdrop-blur">
              <Sparkles size={13} className="text-emerald-400" />
              Your tender desk
            </div>

            <h1 className="max-w-2xl text-4xl font-semibold leading-[1.1] tracking-[-0.045em] sm:text-5xl lg:text-6xl">
              Good work starts with a{" "}
              <span className="text-emerald-400">clear record.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-zinc-400 sm:text-lg">
              Keep tender details, client contacts, and the next steps in one quiet,
              organised workspace.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/sales/tenders/new"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-900/25 transition hover:-translate-y-0.5 hover:bg-emerald-500 hover:shadow-emerald-900/40"
              >
                <FilePlus2 size={17} />
                Add Tender
                <ArrowUpRight size={16} />
              </Link>

              <Link
                to="/sales/tenders"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3.5 text-sm font-semibold text-emerald-300 transition hover:-translate-y-0.5 hover:border-emerald-400/50 hover:bg-emerald-500/15 hover:text-white"
              >
                <ClipboardList size={16} />
                Tender Directory
                <ArrowUpRight size={15} />
              </Link>

              <Link
                to="/sales/projects"
                className="inline-flex items-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/10 px-5 py-3.5 text-sm font-semibold text-violet-300 transition hover:-translate-y-0.5 hover:border-violet-400/50 hover:bg-violet-500/15 hover:text-white"
              >
                <FolderKanban size={16} />
                Project Directory
                <ArrowUpRight size={15} />
              </Link>

              <Link
                to="/sales/clients"
                className="inline-flex items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-5 py-3.5 text-sm font-semibold text-sky-300 transition hover:-translate-y-0.5 hover:border-sky-400/50 hover:bg-sky-500/15 hover:text-white"
              >
                <Building2 size={16} />
                Client Directory
                <ArrowUpRight size={15} />
              </Link>

              <Link
                to="/sales/clients/new"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 px-5 py-3.5 text-sm font-semibold text-zinc-300 transition hover:-translate-y-0.5 hover:border-zinc-700 hover:text-zinc-100"
              >
                <Users size={16} />
                Add a client
              </Link>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-b from-zinc-900 to-zinc-900/50 p-5 shadow-2xl shadow-black/40 sm:p-6">
            <div
              aria-hidden
              className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl"
            />

            <div className="relative">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-zinc-300">
                  Workspace snapshot
                </span>
                <button
                  type="button"
                  onClick={refresh}
                  disabled={isRefreshing}
                  title="Refresh workspace"
                  className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-2 text-zinc-500 transition hover:border-zinc-700 hover:text-emerald-400 disabled:opacity-50"
                >
                  <RefreshCw
                    size={14}
                    className={isRefreshing ? "animate-spin" : ""}
                  />
                </button>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <Metric
                  label="Tenders saved"
                  value={tenders.length}
                  loading={tendersLoading}
                />
                <Metric
                  label="Client records"
                  value={clients.length}
                  loading={clientsLoading}
                />
              </div>

              <div className="mt-4 flex items-start gap-3 rounded-xl border border-zinc-800/60 bg-zinc-950/70 p-4">
                <span className="mt-0.5 rounded-lg bg-emerald-500/10 p-2 text-emerald-400">
                  <FolderKanban size={16} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-zinc-200">
                    Tender & Project Directories
                  </p>
                  <p className="mt-1 text-xs leading-5 text-zinc-400">
                    Open the full tables to review tenders, documents, POs, and
                    project chat rooms.
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-3">
                    <Link
                      to="/sales/tenders"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 hover:underline"
                    >
                      Tender Directory <ArrowUpRight size={13} />
                    </Link>
                    <Link
                      to="/sales/projects"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-violet-400 hover:text-violet-300 hover:underline"
                    >
                      Project Directory <ArrowUpRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {loadError && (
          <div className="mb-10 flex items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/5 px-4 py-3">
            <div className="flex items-center gap-2.5 text-sm text-rose-300">
              <AlertTriangle size={16} />
              Couldn't load the workspace. Check your connection and try again.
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

        <section className="space-y-6 border-t border-zinc-800 pt-7">
          {/* Tender Directory Launcher */}
          <div className="flex flex-col justify-between gap-6 rounded-2xl border border-zinc-800 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-950 p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-400">
                <ClipboardList size={13} />
                Bid Register
              </div>

              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-zinc-100">
                Tender Directory
              </h2>

              <p className="mt-2 text-sm leading-6 text-zinc-400">
                Browse every tender in one table. Open a record to review documents,
                upload a winning purchase order, or record a lost bid.
              </p>

              {!tendersLoading && (
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  <span className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 font-medium text-zinc-200">
                    {tenders.length} Total Tenders
                  </span>
                  <span className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1">
                    Awaiting PO:{" "}
                    <strong className="text-amber-400">
                      {statusCounts.APPLIED || 0}
                    </strong>
                  </span>
                  <span className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1">
                    PO Issued:{" "}
                    <strong className="text-emerald-400">
                      {statusCounts.PO_ISSUED || 0}
                    </strong>
                  </span>
                  <span className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1">
                    Rejected:{" "}
                    <strong className="text-rose-400">
                      {statusCounts.REJECTED || 0}
                    </strong>
                  </span>
                </div>
              )}
            </div>

            <div className="flex shrink-0 flex-col gap-2.5 sm:items-end">
              <Link
                to="/sales/tenders"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-emerald-950/40 transition hover:-translate-y-0.5 hover:bg-emerald-500"
              >
                <ClipboardList size={17} />
                Open Tender Directory
                <ArrowUpRight size={16} />
              </Link>

              <Link
                to="/sales/tenders/new"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950/70 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-700 hover:text-white"
              >
                <Plus size={14} />
                Register New Tender
              </Link>
            </div>
          </div>

          {/* Project Directory Launcher */}
          <div className="flex flex-col justify-between gap-6 rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/20 via-zinc-900 to-zinc-950 p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-violet-400">
                <FolderKanban size={13} />
                Project Workspaces
              </div>

              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-zinc-100">
                Project Directory
              </h2>

              <p className="mt-2 text-sm leading-6 text-zinc-400">
                Find converted projects by code, name, or client, then join the
                project chat room from the directory table.
              </p>

              {!projectsLoading && (
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  <span className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 font-medium text-zinc-200">
                    {projects.length} Active Projects
                  </span>
                  <span className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1">
                    Chat rooms:{" "}
                    <strong className="text-violet-400">{projects.length}</strong>
                  </span>
                </div>
              )}
            </div>

            <div className="flex shrink-0 flex-col gap-2.5 sm:items-end">
              <Link
                to="/sales/projects"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-950/40 transition hover:-translate-y-0.5 hover:bg-violet-500"
              >
                <FolderKanban size={17} />
                Open Project Directory
                <ArrowUpRight size={16} />
              </Link>

              <Link
                to="/sales/tenders"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950/70 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-700 hover:text-white"
              >
                <ClipboardList size={14} />
                Back to Tender Directory
              </Link>
            </div>
          </div>

          {/* Client Directory Launcher */}
          <div className="flex flex-col justify-between gap-6 rounded-2xl border border-zinc-800 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-950 p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/20 bg-sky-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-400">
                <Building2 size={13} />
                Directory & Financial Ledgers
              </div>

              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-zinc-100">
                Client Directory
              </h2>

              <p className="mt-2 text-sm leading-6 text-zinc-400">
                Browse all registered government organizations, private enterprises,
                and main contractors. Click any client to open their dedicated
                dashboard, payment summary, and master ledger.
              </p>

              {!clientsLoading && (
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  <span className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 font-medium text-zinc-200">
                    {clients.length} Total Clients
                  </span>
                  <span className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1">
                    GOVT: <strong className="text-sky-400">{clientTypeBreakdown.govt}</strong>
                  </span>
                  <span className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1">
                    PVT: <strong className="text-emerald-400">{clientTypeBreakdown.pvt}</strong>
                  </span>
                  <span className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1">
                    Main Contractors:{" "}
                    <strong className="text-amber-400">
                      {clientTypeBreakdown.contractor}
                    </strong>
                  </span>
                </div>
              )}
            </div>

            <div className="flex shrink-0 flex-col gap-2.5 sm:items-end">
              <Link
                to="/sales/clients"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-3.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-sky-950/40 transition hover:-translate-y-0.5 hover:bg-sky-400"
              >
                <Building2 size={17} />
                Open Client Directory
                <ArrowUpRight size={16} />
              </Link>

              <Link
                to="/sales/clients/new"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950/70 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-700 hover:text-white"
              >
                <Plus size={14} />
                Register New Client
              </Link>
            </div>
          </div>
        </section>

        <footer className="mt-12 flex flex-col gap-2 border-t border-zinc-800 pt-5 text-xs text-zinc-500 sm:flex-row sm:justify-between">
          <span>Vikram Engineering · Internal workspace</span>
          <span className="inline-flex items-center gap-2">
            <CeoAccessLink />
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Client-linked tender records
          </span>
        </footer>
      </div>
    </main>
  );
}
