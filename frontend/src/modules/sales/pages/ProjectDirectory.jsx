import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  FolderKanban,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
} from "lucide-react";

import Header from "../components/landing/Header";
import {
  EmptyState,
  LoadingChip,
  ProjectTable,
  SearchField,
} from "../components/SalesPrimitives";
import useSalesWorkspace from "../hooks/useSalesWorkspace";
import ProjectChatModal from "../components/ProjectChatModal";
import salesApi, { apiClient } from "../services/salesApi";

const TABS = [
  { key: "ONGOING", label: "Ongoing Projects" },
  { key: "DELIVERED", label: "Delivered Projects" },
  { key: "CANCELLED", label: "Cancelled Projects" },
];

export default function ProjectDirectory() {
  const {
    projects,
    projectsLoading,
    loadError,
    isRefreshing,
    refresh,
    setProjects,
  } = useSalesWorkspace();

  const [searchParams, setSearchParams] = useSearchParams();
  const highlightId = searchParams.get("highlight");
  const highlightTabApplied = useRef(false);

  const [activeTab, setActiveTab] = useState("ONGOING");
  const [query, setQuery] = useState("");
  const [deliveredProjects, setDeliveredProjects] = useState([]);
  const [deliveredLoading, setDeliveredLoading] = useState(true);
  const [deliveredError, setDeliveredError] = useState(false);
  const [cancelledProjects, setCancelledProjects] = useState([]);
  const [cancelledLoading, setCancelledLoading] = useState(true);
  const [cancelledError, setCancelledError] = useState(false);
  const [uploadBusyKey, setUploadBusyKey] = useState(null);
  const [actionError, setActionError] = useState("");
  const [chatProject, setChatProject] = useState(null);
  const tableViewportRef = useRef(null);
  const [scrollMetrics, setScrollMetrics] = useState({ left: 0, max: 0 });

  // ProjectTable owns the actual table markup. Find its horizontally scrollable
  // ancestor so the navigation controls work without changing ProjectTable.
  const getTableScroller = useCallback(() => {
    const root = tableViewportRef.current;
    if (!root) return null;

    const table = root.querySelector("table");
    if (!table) return root;

    let element = table.parentElement;
    while (element && element !== root) {
      if (element.scrollWidth > element.clientWidth + 2) return element;
      element = element.parentElement;
    }

    return root;
  }, []);

  const updateScrollMetrics = useCallback(() => {
    const scroller = getTableScroller();
    if (!scroller) {
      setScrollMetrics({ left: 0, max: 0 });
      return;
    }

    setScrollMetrics({
      left: scroller.scrollLeft,
      max: Math.max(0, scroller.scrollWidth - scroller.clientWidth),
    });
  }, [getTableScroller]);

  const scrollTable = useCallback((direction) => {
    const scroller = getTableScroller();
    if (!scroller) return;

    scroller.scrollBy({
      left: direction * Math.max(260, scroller.clientWidth * 0.7),
      behavior: "smooth",
    });
  }, [getTableScroller]);

  const jumpTable = useCallback((position) => {
    const scroller = getTableScroller();
    if (!scroller) return;

    const max = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    const positions = { start: 0, middle: 0.5, end: 1 };
    scroller.scrollTo({
      left: max * positions[position],
      behavior: "smooth",
    });
  }, [getTableScroller]);

  const fetchDelivered = useCallback(async () => {
    try {
      setDeliveredLoading(true);
      setDeliveredError(false);
      const res = await salesApi.get("/projects", {
        params: { status: "COMPLETED" },
      });
      setDeliveredProjects(Array.isArray(res.data) ? res.data : res.data?.data || []);
    } catch (error) {
      console.error("Failed to fetch delivered projects", error);
      setDeliveredError(true);
    } finally {
      setDeliveredLoading(false);
    }
  }, []);

  const fetchCancelled = useCallback(async () => {
    try {
      setCancelledLoading(true);
      setCancelledError(false);
      const res = await salesApi.get("/projects", { params: { status: "CANCELLED" } });
      setCancelledProjects(Array.isArray(res.data) ? res.data : res.data?.data || []);
    } catch (error) {
      console.error("Failed to fetch cancelled projects", error);
      setCancelledError(true);
    } finally {
      setCancelledLoading(false);
    }
  }, []);

  useEffect(() => {
    // Hydrate non-active project statuses for their directory tabs.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDelivered();
    fetchCancelled();
  }, [fetchDelivered, fetchCancelled]);

  useEffect(() => {
    if (!highlightId || highlightTabApplied.current) return;

    const targetTab = projects.some((project) => project._id === highlightId)
      ? "ONGOING"
      : deliveredProjects.some((project) => project._id === highlightId)
        ? "DELIVERED"
        : cancelledProjects.some((project) => project._id === highlightId)
          ? "CANCELLED"
          : null;

    if (targetTab) {
      highlightTabApplied.current = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveTab(targetTab);
    }
  }, [highlightId, projects, deliveredProjects, cancelledProjects]);

  const clearHighlight = () => {
    if (!searchParams.has("highlight")) return;
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("highlight");
    setSearchParams(nextParams, { replace: true });
  };

  const handleRefresh = () => {
    setActionError("");
    refresh();
    fetchDelivered();
    fetchCancelled();
  };

  const isDelivered = activeTab === "DELIVERED";
  const isCancelled = activeTab === "CANCELLED";
  const currentProjects = isDelivered
    ? deliveredProjects
    : isCancelled ? cancelledProjects : projects;
  const currentLoading = isDelivered
    ? deliveredLoading
    : isCancelled ? cancelledLoading : projectsLoading;
  const currentError = isDelivered
    ? deliveredError
    : isCancelled ? cancelledError : loadError;

  const filteredProjects = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return currentProjects;

    return currentProjects.filter(
      (project) =>
        (project.projectCode || "").toLowerCase().includes(term) ||
        (project.projectName || "").toLowerCase().includes(term) ||
        (project.client?.name || "").toLowerCase().includes(term) ||
        (project.tender?.title || "").toLowerCase().includes(term),
    );
  }, [currentProjects, query]);

  useEffect(() => {
    const scroller = getTableScroller();
    if (!scroller) return undefined;
    scroller.classList.add("project-directory-scroll");

    const handleScroll = () => updateScrollMetrics();
    scroller.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    updateScrollMetrics();

    return () => {
      scroller.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [getTableScroller, updateScrollMetrics, filteredProjects.length, currentLoading, activeTab]);

  const handleViewProjectDoc = useCallback(async (doc) => {
    try {
      setActionError("");
      const res = await apiClient.get("/projects/view-file", {
        params: { fileKey: doc.key, originalName: doc.originalName },
      });
      window.open(res.data.url, "_blank", "noopener,noreferrer");
    } catch (error) {
      console.error("Failed to open project document", error);
      setActionError("Could not open this document. Please try again.");
    }
  }, []);

  const handleDownloadProjectDoc = useCallback(async (doc) => {
    try {
      setActionError("");
      const res = await apiClient.get("/projects/download-file", {
        params: { fileKey: doc.key, originalName: doc.originalName },
      });
      const link = document.createElement("a");
      link.href = res.data.url;
      link.setAttribute("download", doc.originalName);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (error) {
      console.error("Failed to download project document", error);
      setActionError("Could not download this document. Please try again.");
    }
  }, []);

  const handleUploadPaymentDetails = useCallback(async (projectId, event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("targetVault", "financeData.paymentDetails");
    formData.append("projectDocs", file);

    setActionError("");
    setUploadBusyKey(`payment-${projectId}`);
    try {
      const res = await apiClient.post(`/projects/${projectId}/files`, formData);
      setDeliveredProjects((previous) =>
        previous.map((project) =>
          project._id === projectId ? res.data : project,
        ),
      );
    } catch (error) {
      console.error("Failed to upload payment details", error);
      setActionError(
        error.response?.data?.error || "Could not upload payment details. Please try again.",
      );
    } finally {
      setUploadBusyKey(null);
      event.target.value = null;
    }
  }, []);

  const handleUpdateProjectShortDescription = useCallback(async (projectId, shortDescription) => {
    setActionError("");
    setUploadBusyKey(`description-${projectId}`);
    try {
      const res = await salesApi.patch(`/projects/${projectId}/short-description`, {
        shortDescription,
      });
      const updatedProject = res.data;
      setProjects((previous) => previous.map((project) =>
        project._id === projectId ? updatedProject : project,
      ));
      setDeliveredProjects((previous) => previous.map((project) =>
        project._id === projectId ? updatedProject : project,
      ));
      return true;
    } catch (error) {
      console.error("Failed to update project short description", error);
      setActionError(
        error.response?.data?.error || "Could not save the short description. Please try again.",
      );
      return false;
    } finally {
      setUploadBusyKey(null);
    }
  }, [setProjects]);

  return (
    <main className="relative min-h-screen overflow-clip bg-zinc-950 text-zinc-100">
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
            onClick={handleRefresh}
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
            Track ongoing projects and delivered project documents, POs, quality records,
            and payment details.
          </p>
        </section>

        <div
          role="tablist"
          aria-label="Project directory sections"
          className="mt-6 flex gap-2 border-b border-zinc-800"
        >
          {TABS.map((tab) => {
            const selected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setActiveTab(tab.key);
                  setActionError("");
                  if (tab.key === "CANCELLED") fetchCancelled();
                }}
                className={`-mb-px border-b-2 px-4 py-3 text-sm font-semibold transition ${
                  selected
                    ? "border-emerald-500 text-emerald-300"
                    : "border-transparent text-zinc-500 hover:text-zinc-200"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {actionError && (
          <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-rose-500/20 bg-rose-500/5 px-4 py-3 text-sm text-rose-300">
            <AlertTriangle size={16} />
            {actionError}
          </div>
        )}

        {currentError && (
          <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/5 px-4 py-3">
            <div className="flex items-center gap-2.5 text-sm text-rose-300">
              <AlertTriangle size={16} />
              Couldn't load projects. Check your connection and try again.
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="shrink-0 rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/10"
            >
              Retry
            </button>
          </div>
        )}

        <section className="mt-6 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search project, code, or client…"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            {currentLoading ? (
              <LoadingChip label="Loading projects…" />
            ) : (
              <span className="text-xs tabular-nums text-zinc-500">
                {filteredProjects.length} of {currentProjects.length} projects
              </span>
            )}

            <div
              className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900/80 p-1"
              role="group"
              aria-label="Horizontal project table navigation"
            >
              {[
                { key: "start", label: "Core", active: scrollMetrics.max === 0 || scrollMetrics.left / Math.max(scrollMetrics.max, 1) < 0.33 },
                { key: "middle", label: "Docs", active: scrollMetrics.max > 0 && scrollMetrics.left / scrollMetrics.max >= 0.33 && scrollMetrics.left / scrollMetrics.max < 0.75 },
                { key: "end", label: "Finance", active: scrollMetrics.max > 0 && scrollMetrics.left / scrollMetrics.max >= 0.75 },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => jumpTable(item.key)}
                  disabled={scrollMetrics.max === 0}
                  className={`rounded-lg px-3 py-2 text-[11px] font-semibold transition disabled:cursor-default disabled:opacity-50 ${
                    item.active
                      ? "bg-emerald-500/10 text-emerald-300"
                      : "text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}

              <span className="mx-1 h-5 w-px bg-zinc-700" aria-hidden="true" />

              <button
                type="button"
                onClick={() => scrollTable(-1)}
                disabled={scrollMetrics.left <= 1}
                aria-label="Scroll project table left"
                title="Scroll left"
                className="grid h-8 w-8 place-items-center rounded-lg bg-zinc-800 text-zinc-400 transition hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => scrollTable(1)}
                disabled={scrollMetrics.left >= scrollMetrics.max - 1}
                aria-label="Scroll project table right"
                title="Scroll right"
                className="grid h-8 w-8 place-items-center rounded-lg bg-zinc-800 text-zinc-400 transition hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </section>

        <section className="mt-6">
          {!currentLoading && currentProjects.length === 0 ? (
            <EmptyState
              icon={<FolderKanban size={21} />}
              tone="bg-emerald-500/10 text-emerald-400"
              title={isDelivered ? "No delivered projects yet" : isCancelled ? "No cancelled projects" : "No ongoing projects yet"}
              description={
                isDelivered
                  ? "Completed projects will appear here with their payment details."
                  : isCancelled
                    ? "Projects cancelled by the CEO will appear here."
                    : "Converted projects will appear here with their PO and quality documents."
              }
            />
          ) : !currentLoading && filteredProjects.length === 0 ? (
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
            <div
              ref={tableViewportRef}
              className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/70"
            >
              <style>{`
                .project-directory-scroll {
                  scrollbar-width: thin;
                  scrollbar-color: #3f3f46 #18181b;
                  scroll-behavior: smooth;
                }
                .project-directory-scroll::-webkit-scrollbar { height: 8px; width: 8px; }
                .project-directory-scroll::-webkit-scrollbar-track { background: #18181b; }
                .project-directory-scroll::-webkit-scrollbar-thumb {
                  background: #3f3f46;
                  border: 2px solid #18181b;
                  border-radius: 9999px;
                }
                .project-directory-scroll::-webkit-scrollbar-thumb:hover { background: #10b981; }
              `}</style>
              <ProjectTable
                projects={filteredProjects}
                loading={currentLoading}
                type={isDelivered || isCancelled ? "DELIVERED" : "ONGOING"}
                busyKey={uploadBusyKey}
                onViewProjectDoc={handleViewProjectDoc}
                onDownloadProjectDoc={handleDownloadProjectDoc}
                onUploadPaymentDetails={handleUploadPaymentDetails}
                onUpdateProjectShortDescription={handleUpdateProjectShortDescription}
                onJoinChat={setChatProject}
                highlightKey={highlightId}
                onHighlightEnd={clearHighlight}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 bg-zinc-950/70 px-4 py-3">
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <span className="text-emerald-400" aria-hidden="true">↔</span>
                  <span>
                    {scrollMetrics.max === 0
                      ? "All project columns are visible"
                      : scrollMetrics.left / scrollMetrics.max < 0.33
                        ? "Viewing core project details · Scroll right for documents and finance"
                        : scrollMetrics.left / scrollMetrics.max < 0.75
                          ? "Viewing document columns · Continue right for finance"
                          : "Viewing finance and delivery columns · Scroll left for project details"}
                  </span>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-600">
                  Horizontal table navigation
                </span>
              </div>
            </div>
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
        project={chatProject}
        onClose={() => setChatProject(null)}
      />
    </main>
  );
}
