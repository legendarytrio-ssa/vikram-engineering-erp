import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  FolderKanban,
  RefreshCw,
  X,
} from "lucide-react";

import Header from "../components/landing/Header";
import ProjectChatModal from "../components/ProjectChatModal";
import {
  EmptyState,
  LoadingChip,
  ProjectTable,
  SearchField,
} from "../components/SalesPrimitives";
import useSalesWorkspace from "../hooks/useSalesWorkspace";

export default function ProjectDirectory() {
  const {
    projects,
    projectsLoading,
    loadError,
    isRefreshing,
    activeProject,
    setActiveProjectCode,
    refresh,
  } = useSalesWorkspace();

  const [query, setQuery] = useState("");

  const filteredProjects = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return projects;

    return projects.filter(
      (project) =>
        (project.projectCode || "").toLowerCase().includes(term) ||
        (project.projectName || "").toLowerCase().includes(term) ||
        (project.client?.name || "").toLowerCase().includes(term) ||
        (project.tender?.title || "").toLowerCase().includes(term),
    );
  }, [projects, query]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-zinc-950 text-zinc-100">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-48 left-1/2 h-[520px] w-[840px] -translate-x-1/2 rounded-full bg-emerald-500/[0.06] blur-[130px]" />
        <div className="absolute inset-0 [background-image:linear-gradient(rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 py-7 sm:px-8 lg:px-10">
        <Header eyebrow="PROJECT DIRECTORY" />

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/sales"
            className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 transition hover:text-zinc-200"
          >
            <ArrowLeft size={16} /> Back to Tender Desk
          </Link>

          <button
            type="button"
            onClick={refresh}
            disabled={isRefreshing}
            title="Refresh project directory"
            className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-2.5 text-zinc-400 transition hover:border-zinc-700 hover:text-white disabled:opacity-50"
          >
            <RefreshCw size={15} className={isRefreshing ? "animate-spin" : ""} />
          </button>
        </div>

        <section className="mt-6 border-b border-zinc-800 pb-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-400">
            Project workspaces
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Project Directory
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
            Find a converted project by code, name, or client, then join its chat room
            to coordinate with the delivery team.
          </p>
        </section>

        {loadError && (
          <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/5 px-4 py-3">
            <div className="flex items-center gap-2.5 text-sm text-rose-300">
              <AlertTriangle size={16} />
              Couldn't load projects. Check your connection and try again.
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
            placeholder="Search project, code, or client…"
          />

          {projectsLoading ? (
            <LoadingChip label="Loading projects…" />
          ) : (
            <span className="text-xs tabular-nums text-zinc-500">
              {filteredProjects.length} of {projects.length} projects
            </span>
          )}
        </section>

        <section className="mt-6">
          {!projectsLoading && projects.length === 0 ? (
            <EmptyState
              icon={<FolderKanban size={21} />}
              tone="bg-emerald-500/10 text-emerald-400"
              title="No active projects yet"
              description="Convert a won tender into a project and it will appear here with its own chat room."
            />
          ) : !projectsLoading && filteredProjects.length === 0 ? (
            <EmptyState
              icon={<X size={20} />}
              tone="bg-zinc-800 text-zinc-400"
              title="No matching projects"
              description="Try a different search term."
              action={
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-zinc-100"
                >
                  <X size={13} />
                  Clear search
                </button>
              }
            />
          ) : (
            <ProjectTable
              projects={filteredProjects}
              loading={projectsLoading}
              onJoinChat={setActiveProjectCode}
            />
          )}
        </section>

        <div className="mt-8 flex flex-wrap gap-3 border-t border-zinc-800 pt-5">
          <Link
            to="/sales/tenders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 transition hover:text-emerald-300"
          >
            Tender Directory <ArrowUpRight size={13} />
          </Link>
          <Link
            to="/sales/clients"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 transition hover:text-sky-300"
          >
            Client Directory <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>

      <ProjectChatModal
        project={activeProject}
        onClose={() => setActiveProjectCode(null)}
      />
    </main>
  );
}
