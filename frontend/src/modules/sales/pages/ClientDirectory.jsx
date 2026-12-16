import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Download,
  FilePlus2,
  FileText,
  FolderOpen,
  Loader2,
  Paperclip,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";

import Header from "../components/landing/Header";
import salesApi from "../services/salesApi";

const TYPE_STYLES = {
  GOVT: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  PVT: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  MAIN_CONTRACTOR: "border-amber-500/30 bg-amber-500/10 text-amber-300",
};

const TYPE_LABELS = {
  GOVT: "GOVT",
  PVT: "PVT",
  MAIN_CONTRACTOR: "MAIN CONTRACTOR",
};

const fileTone = (name = "") => {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return "bg-rose-500/10 text-rose-400";
  if (["xls", "xlsx", "csv"].includes(ext)) return "bg-emerald-500/10 text-emerald-400";
  if (["doc", "docx"].includes(ext)) return "bg-sky-500/10 text-sky-400";
  if (["png", "jpg", "jpeg", "webp", "svg"].includes(ext)) return "bg-violet-500/10 text-violet-400";
  return "bg-zinc-500/10 text-zinc-400";
};

export default function ClientDirectory() {
  const navigate = useNavigate();

  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");

  // Optional slide-over drawer for quick document management
  const [docClientId, setDocClientId] = useState(null);
  const [uploadingDocs, setUploadingDocs] = useState(false);

  const fetchClients = useCallback(async () => {
    try {
      setLoading(true);
      const res = await salesApi.get("/clients/getAllClients");
      setClients(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Failed to fetch clients:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  const counts = useMemo(() => {
    return clients.reduce(
      (acc, c) => {
        acc.ALL += 1;
        if (c.type) acc[c.type] = (acc[c.type] || 0) + 1;
        return acc;
      },
      { ALL: 0, GOVT: 0, PVT: 0, MAIN_CONTRACTOR: 0 }
    );
  }, [clients]);

  const filteredClients = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients.filter((client) => {
      if (typeFilter !== "ALL" && client.type !== typeFilter) return false;
      if (!q) return true;
      return (
        (client.name || "").toLowerCase().includes(q) ||
        (client.type || "").toLowerCase().includes(q) ||
        (client.contactNo || "").toLowerCase().includes(q) ||
        (client.organisationCEO || "").toLowerCase().includes(q)
      );
    });
  }, [clients, query, typeFilter]);

  const docClient = clients.find((c) => c._id === docClientId) || null;

  const handleDownloadFile = async (fileKey, originalName) => {
    try {
      const res = await salesApi.get("/clients/download-file", {
        params: { fileKey, originalName },
      });
      const link = document.createElement("a");
      link.href = res.data.url;
      link.setAttribute("download", originalName);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      console.error("Download failed:", err);
    }
  };

  const handleAddClientFile = async (e, clientId) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const formData = new FormData();
    Array.from(files).forEach((file) => formData.append("clientDocs", file));

    setUploadingDocs(true);
    try {
      const res = await salesApi.post(`/clients/${clientId}/files`, formData);
      setClients((prev) => prev.map((c) => (c._id === clientId ? res.data : c)));
    } catch (err) {
      console.error("Upload failed:", err);
    } finally {
      setUploadingDocs(false);
      e.target.value = null;
    }
  };

  const handleDeleteClientFile = async (clientId, fileKey) => {
    try {
      const res = await salesApi.delete(`/clients/${clientId}/files`, {
        data: { fileKey },
      });
      setClients((prev) => prev.map((c) => (c._id === clientId ? res.data : c)));
    } catch (err) {
      console.error("Delete failed:", err);
    }
  };

  const filterChips = [
    { key: "ALL", label: "All Clients", count: counts.ALL },
    { key: "GOVT", label: "Government", count: counts.GOVT },
    { key: "PVT", label: "Private", count: counts.PVT },
    { key: "MAIN_CONTRACTOR", label: "Main Contractors", count: counts.MAIN_CONTRACTOR },
  ];

  return (
    <main className="relative min-h-screen overflow-hidden bg-zinc-950 text-zinc-100">
      {/* Ambient backdrop */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-48 left-1/2 h-[520px] w-[840px] -translate-x-1/2 rounded-full bg-sky-500/[0.06] blur-[130px]" />
        <div className="absolute inset-0 [background-image:linear-gradient(rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 py-7 sm:px-8 lg:px-10">
        <Header eyebrow="CLIENT DIRECTORY" />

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
              onClick={fetchClients}
              disabled={loading}
              title="Refresh client directory"
              className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-2.5 text-zinc-400 transition hover:border-zinc-700 hover:text-white disabled:opacity-50"
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            </button>

            <Link
              to="/sales/clients/new"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-500"
            >
              <Plus size={16} />
              Add Client
            </Link>
          </div>
        </div>

        {/* Page Title */}
        <section className="mt-6 border-b border-zinc-800 pb-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-400">
            CRM & MASTER LEDGERS
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Client Directory
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
            Select any client below to open their financial dashboard, inspect payment dues, and manage their Master Ledger.
          </p>
        </section>

        {/* Search & Filter Bar */}
        <section className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, CEO, or phone…"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900/70 py-2.5 pl-9 pr-9 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-sky-500/50 focus:ring-4 focus:ring-sky-500/10"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {filterChips.map((chip) => {
              const isActive = typeFilter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setTypeFilter(chip.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                    isActive
                      ? "border-sky-500/40 bg-sky-500/10 text-sky-300"
                      : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                  }`}
                >
                  {chip.label}
                  <span className={isActive ? "text-sky-400/80" : "text-zinc-600"}>
                    {chip.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Client Cards Grid */}
        <section className="mt-6">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-44 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5"
                />
              ))}
            </div>
          ) : clients.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 px-5 py-14 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-sky-500/10 text-sky-400">
                <Users size={22} />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-zinc-200">No clients registered yet</h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-zinc-400">
                Add your first client to automatically generate their Master Ledger.
              </p>
              <Link
                to="/sales/clients/new"
                className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Plus size={14} /> Add Client
              </Link>
            </div>
          ) : filteredClients.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 px-5 py-14 text-center">
              <h3 className="text-sm font-semibold text-zinc-200">No matching clients</h3>
              <p className="mt-1 text-xs text-zinc-400">
                Try clearing your search or switching the category filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setTypeFilter("ALL");
                }}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:border-zinc-600"
              >
                <X size={13} /> Clear filters
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredClients.map((client) => {
                const docsCount = client.clientDocs?.length || 0;
                return (
                  <div
                    key={client._id}
                    onClick={() => navigate(`/sales/clients/${client._id}`)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        navigate(`/sales/clients/${client._id}`);
                      }
                    }}
                    className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-900/75 p-5 text-left transition hover:-translate-y-0.5 hover:border-sky-500/40 hover:bg-zinc-900 hover:shadow-xl hover:shadow-black/30"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 transition group-hover:border-sky-500/30 group-hover:text-sky-400">
                          <Building2 size={18} />
                        </span>

                        <span
                          className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] ${
                            TYPE_STYLES[client.type] ||
                            "border-zinc-700 bg-zinc-800 text-zinc-300"
                          }`}
                        >
                          {TYPE_LABELS[client.type] || client.type || "Client"}
                        </span>
                      </div>

                      <h3 className="mt-4 line-clamp-2 text-base font-semibold text-zinc-100 group-hover:text-white">
                        {client.name}
                      </h3>

                      <div className="mt-2 space-y-1 text-xs text-zinc-400">
                        <p className="inline-flex items-center gap-1.5">
                          <Phone size={12} className="text-zinc-500" />
                          {client.contactNo || "No contact number"}
                        </p>
                        {client.organisationCEO && (
                          <p className="flex items-center gap-1.5 truncate">
                            <UserCheck size={12} className="text-zinc-500" />
                            {client.organisationCEO}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-zinc-800/80 pt-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDocClientId(client._id);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 text-[11px] font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
                      >
                        <Paperclip size={11} />
                        {docsCount} {docsCount === 1 ? "doc" : "docs"}
                      </button>

                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 transition group-hover:text-sky-300">
                        Open Dashboard
                        <ArrowUpRight
                          size={14}
                          className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Quick Document Drawer (preserves clientDocs upload/download/delete) */}
      {docClient && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setDocClientId(null)}
            aria-hidden
          />

          <aside className="relative flex h-full w-full flex-col border-l border-zinc-800 bg-zinc-900 shadow-2xl sm:max-w-md">
            <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-5 py-4">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
                  Client Documents
                </p>
                <h2 className="mt-1 truncate text-base font-semibold text-zinc-100">
                  {docClient.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDocClientId(null)}
                className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-2 text-zinc-400 hover:text-zinc-100"
              >
                <X size={15} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              <button
                type="button"
                onClick={() => navigate(`/sales/clients/${docClient._id}`)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-sky-400"
              >
                Open Client Dashboard & Ledger
                <ArrowUpRight size={15} />
              </button>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FolderOpen size={14} className="text-zinc-500" />
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
                      Attached Files ({docClient.clientDocs?.length || 0})
                    </span>
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-emerald-500/30 bg-emerald-500/5 px-3 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/10">
                    {uploadingDocs ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Plus size={13} />
                    )}
                    {uploadingDocs ? "Uploading…" : "Add files"}
                    <input
                      type="file"
                      multiple
                      className="hidden"
                      disabled={uploadingDocs}
                      onChange={(e) => handleAddClientFile(e, docClient._id)}
                    />
                  </label>
                </div>

                {(docClient.clientDocs || []).length === 0 ? (
                  <div className="flex items-center gap-3 rounded-xl border border-dashed border-zinc-800 bg-zinc-950/50 px-4 py-5">
                    <FilePlus2 size={18} className="text-zinc-600" />
                    <p className="text-xs text-zinc-400">
                      No contracts, GST certificates, or documents uploaded yet.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {docClient.clientDocs.map((doc) => (
                      <li
                        key={doc._id}
                        className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-2.5"
                      >
                        <span
                          className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${fileTone(
                            doc.originalName
                          )}`}
                        >
                          <FileText size={14} />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-xs font-medium text-zinc-200">
                          {doc.originalName}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDownloadFile(doc.key, doc.originalName)}
                          className="rounded-md p-1.5 text-zinc-400 hover:bg-emerald-500/10 hover:text-emerald-400"
                          title="Download"
                        >
                          <Download size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClientFile(docClient._id, doc.key)}
                          className="rounded-md p-1.5 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-400"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}