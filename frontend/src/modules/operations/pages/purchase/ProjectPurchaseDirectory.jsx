
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Search,
  RefreshCw,
  Loader2,
  FolderKanban,
  ChevronDown,
  ChevronRight,
  Plus,
  Eye,
  MessageSquare,
  Package,
  AlertCircle,
  X,
} from "lucide-react";

import { getActiveProjectsForPurchase } from "../../services/projectPurchaseService.js";

import OperationsChatModal from "../../components/OperationsChatModal.jsx";

export default function ProjectPurchaseDirectory() {
  const navigate = useNavigate();

  // ==================================================
  // STATES
  // ==================================================

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [openActionId, setOpenActionId] = useState(null);
  const [chatProject, setChatProject] = useState(null);

  // ==================================================
  // FETCH ACTIVE PROJECTS
  // ==================================================

  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getActiveProjectsForPurchase();

      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("FETCH PROJECT PURCHASE DIRECTORY ERROR:", err);

      setError(
        err.message || "Unable to load active projects."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // ==================================================
  // SEARCH FILTER
  // ==================================================

  const filteredProjects = projects.filter((project) => {
    const search = searchTerm.trim().toLowerCase();

    if (!search) return true;

    return (
      project.projectCode?.toLowerCase().includes(search) ||
      project.projectName?.toLowerCase().includes(search)
    );
  });

  // ==================================================
  // ACTION DROPDOWN
  // ==================================================

  const toggleActionDropdown = (projectId) => {
    setOpenActionId((current) =>
      current === projectId ? null : projectId
    );
  };

  // ==================================================
  // CREATE NEW PO
  // ==================================================

  const handleCreatePO = (project) => {
    setOpenActionId(null);

    navigate(
      `/operations/purchase/projects/${project._id}/purchase-orders/new`
    );
  };

  // ==================================================
  // VIEW PROJECT POS
  // ==================================================

  const handleViewPOs = (project) => {
    setOpenActionId(null);

    navigate(
      `/operations/purchase/projects/${project._id}/purchase-orders`
    );
  };

  // ==================================================
  // JOIN CHAT ROOM
  // ==================================================

  const handleJoinChat = (project) => {
    setOpenActionId(null);
    setChatProject(project);
  };

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <div className="min-h-screen bg-zinc-950 px-4 py-6 text-zinc-100 sm:px-6 lg:px-8">

      <div className="mx-auto max-w-[1500px] space-y-6">

        {/* ==================================================
            PAGE HEADER
        ================================================== */}

        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">

          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-500">
              <Package size={15} />
              Purchase Department
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Project Purchase
            </h1>

            <p className="mt-2 text-sm text-zinc-500">
              Manage purchase orders and procurement activities across active projects.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchProjects}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-emerald-500/40 hover:bg-zinc-800 hover:text-emerald-400 disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* ==================================================
            PROJECT SUMMARY
        ================================================== */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Active Projects
                </p>

                <p className="mt-2 text-3xl font-semibold tabular-nums text-white">
                  {loading ? "—" : projects.length}
                </p>

                <p className="mt-1 text-xs text-zinc-500">
                  Projects available for procurement
                </p>
              </div>

              <div className="grid h-12 w-12 place-items-center rounded-xl border border-emerald-500/20 bg-emerald-500/10">
                <FolderKanban
                  size={22}
                  className="text-emerald-400"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Displayed Projects
                </p>

                <p className="mt-2 text-3xl font-semibold tabular-nums text-white">
                  {loading ? "—" : filteredProjects.length}
                </p>

                <p className="mt-1 text-xs text-zinc-500">
                  Based on the current search
                </p>
              </div>

              <div className="grid h-12 w-12 place-items-center rounded-xl border border-zinc-700 bg-zinc-800">
                <Package
                  size={22}
                  className="text-zinc-300"
                />
              </div>
            </div>
          </div>

        </div>

        {/* ==================================================
            PROJECT DIRECTORY
        ================================================== */}

        <div className="overflow-visible rounded-xl border border-zinc-800 bg-zinc-900/60">

          {/* Directory Header */}

          <div className="flex flex-col justify-between gap-4 border-b border-zinc-800 px-5 py-5 sm:flex-row sm:items-center">

            <div>
              <h2 className="text-base font-semibold text-white">
                Ongoing Projects
              </h2>

              <p className="mt-1 text-xs text-zinc-500">
                Select a project to manage its purchase orders.
              </p>
            </div>

            {/* Search */}

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
              />

              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search project code or name..."
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 py-2.5 pl-9 pr-9 text-sm text-zinc-200 outline-none transition placeholder:text-zinc-600 focus:border-emerald-500/50"
              />

              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 transition hover:text-white"
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>

          {/* Loading */}

          {loading && (
            <div className="flex min-h-[280px] flex-col items-center justify-center gap-3">
              <Loader2
                size={28}
                className="animate-spin text-emerald-400"
              />

              <p className="text-sm text-zinc-500">
                Loading active projects...
              </p>
            </div>
          )}

          {/* Error */}

          {!loading && error && (
            <div className="flex min-h-[280px] flex-col items-center justify-center px-5 text-center">

              <div className="mb-4 grid h-12 w-12 place-items-center rounded-xl border border-red-500/20 bg-red-500/10">
                <AlertCircle
                  size={22}
                  className="text-red-400"
                />
              </div>

              <p className="text-sm font-medium text-zinc-200">
                Unable to load projects
              </p>

              <p className="mt-1 max-w-md text-xs text-zinc-500">
                {error}
              </p>

              <button
                type="button"
                onClick={fetchProjects}
                className="mt-5 inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm text-zinc-300 transition hover:border-emerald-500/40 hover:text-emerald-400"
              >
                <RefreshCw size={14} />
                Try Again
              </button>
            </div>
          )}

          {/* Table */}

          {!loading && !error && (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[950px] border-collapse text-left">

                <thead>
                  <tr className="border-b border-zinc-800 bg-zinc-950/70">

                    <th className="w-[90px] px-5 py-4 text-center text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      Sl. No.
                    </th>

                    <th className="w-[220px] px-5 py-4 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      Project Code
                    </th>

                    <th className="px-5 py-4 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      Project Brief
                    </th>

                    <th className="w-[190px] px-5 py-4 text-center text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      Take Action
                    </th>

                    <th className="w-[210px] px-5 py-4 text-center text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      Project Communication
                    </th>

                  </tr>
                </thead>

                <tbody className="divide-y divide-zinc-800/80">

                  {filteredProjects.map((project, index) => (
                    <tr
                      key={project._id}
                      className="group transition-colors hover:bg-zinc-800/30"
                    >

                      {/* Serial Number */}

                      <td className="px-5 py-5 text-center text-sm tabular-nums text-zinc-500">
                        {index + 1}
                      </td>

                      {/* Project Code */}

                      <td className="px-5 py-5">
                        <div className="inline-flex items-center gap-2 rounded-md border border-zinc-700/80 bg-zinc-950 px-3 py-2">
                          <FolderKanban
                            size={14}
                            className="text-emerald-400"
                          />

                          <span className="text-sm font-semibold tracking-wide text-zinc-200">
                            {project.projectCode}
                          </span>
                        </div>
                      </td>

                      {/* Project Name / Brief */}

                      <td className="px-5 py-5">
                        <p className="max-w-xl text-sm font-medium text-zinc-200">
                          {project.projectName || "Untitled Project"}
                        </p>
                      </td>

                      {/* Take Action */}

                      <td className="px-5 py-5 text-center">
                        <div className="relative inline-block">

                          <button
                            type="button"
                            onClick={() =>
                              toggleActionDropdown(project._id)
                            }
                            aria-expanded={
                              openActionId === project._id
                            }
                            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition ${
                              openActionId === project._id
                                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                                : "border-zinc-700 bg-zinc-800/80 text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-400"
                            }`}
                          >
                            Actions

                            <ChevronDown
                              size={15}
                              className={`transition-transform ${
                                openActionId === project._id
                                  ? "rotate-180"
                                  : ""
                              }`}
                            />
                          </button>

                          {openActionId === project._id && (
                            <>
                              {/* Dropdown backdrop */}

                              <button
                                type="button"
                                aria-label="Close actions menu"
                                className="fixed inset-0 z-20 cursor-default"
                                onClick={() => setOpenActionId(null)}
                              />

                              {/* Dropdown menu */}

                              <div className="absolute right-0 top-full z-30 mt-2 w-52 overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 p-1.5 text-left shadow-2xl shadow-black/50">

                                <button
                                  type="button"
                                  onClick={() => handleCreatePO(project)}
                                  className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm text-zinc-300 transition hover:bg-emerald-500/10 hover:text-emerald-400"
                                >
                                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-500/10">
                                    <Plus
                                      size={16}
                                      className="text-emerald-400"
                                    />
                                  </div>

                                  <div>
                                    <p className="font-medium">
                                      Create New PO
                                    </p>
                                    <p className="mt-0.5 text-[10px] text-zinc-500">
                                      Create a purchase order
                                    </p>
                                  </div>
                                </button>

                                <div className="mx-2 border-t border-zinc-800" />

                                <button
                                  type="button"
                                  onClick={() => handleViewPOs(project)}
                                  className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm text-zinc-300 transition hover:bg-emerald-500/10 hover:text-emerald-400"
                                >
                                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-zinc-800">
                                    <Eye
                                      size={16}
                                      className="text-zinc-400"
                                    />
                                  </div>

                                  <div>
                                    <p className="font-medium">
                                      View POs
                                    </p>
                                    <p className="mt-0.5 text-[10px] text-zinc-500">
                                      View project purchase orders
                                    </p>
                                  </div>
                                </button>

                              </div>
                            </>
                          )}

                        </div>
                      </td>

                      {/* Join Chat Room */}

                      <td className="px-5 py-5 text-center">
                        <button
                          type="button"
                          onClick={() => handleJoinChat(project)}
                          className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-400 transition hover:border-emerald-400/50 hover:bg-emerald-500/20"
                        >
                          <MessageSquare size={15} />
                          Join Chat Room
                          <ChevronRight
                            size={14}
                            className="opacity-60"
                          />
                        </button>
                      </td>

                    </tr>
                  ))}

                </tbody>
              </table>

              {/* Empty State */}

              {filteredProjects.length === 0 && (
                <div className="flex min-h-[260px] flex-col items-center justify-center px-5 text-center">

                  <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-zinc-800 bg-zinc-950">
                    <FolderKanban
                      size={24}
                      className="text-zinc-600"
                    />
                  </div>

                  <p className="text-sm font-medium text-zinc-300">
                    {searchTerm
                      ? "No matching projects found"
                      : "No ongoing projects available"}
                  </p>

                  <p className="mt-1 text-xs text-zinc-500">
                    {searchTerm
                      ? "Try searching with a different project code or name."
                      : "Active projects will appear here when available."}
                  </p>

                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm("")}
                      className="mt-4 text-xs font-medium text-emerald-400 hover:text-emerald-300"
                    >
                      Clear Search
                    </button>
                  )}

                </div>
              )}

            </div>
          )}

          {/* Directory Footer */}

          {!loading && !error && projects.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 bg-zinc-950/50 px-5 py-3">
              <p className="text-xs text-zinc-500">
                Showing{" "}
                <span className="font-medium text-zinc-300">
                  {filteredProjects.length}
                </span>{" "}
                of{" "}
                <span className="font-medium text-zinc-300">
                  {projects.length}
                </span>{" "}
                active projects
              </p>

              <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-emerald-500/80">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Active Projects
              </span>
            </div>
          )}

        </div>
      </div>

      {/* ==================================================
          PROJECT PROCUREMENT CHAT MODAL
      ================================================== */}

      {chatProject && (
        <OperationsChatModal
          project={chatProject}
          onClose={() => setChatProject(null)}
        />
      )}

    </div>
  );
}
