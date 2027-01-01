import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ClientRecordsModal from "../components/clientRecordModal";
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

import DataTable from "../components/DataTable";
import Header from "../components/landing/Header";
import CeoAccessLink from "../components/CeoAccessLink";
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

const STATUS_PILLS = {
  PENDING: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  APPLIED: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  PO_ISSUED: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  CEO_APPROVED: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  LIVE: "border-teal-500/30 bg-teal-500/10 text-teal-300",
  REJECTED: "border-rose-500/25 bg-rose-500/[0.08] text-rose-300",
  ACTIVE: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  ON_HOLD: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  COMPLETED: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  CANCELLED: "border-rose-500/25 bg-rose-500/[0.08] text-rose-300",
};

const StatusChip = ({ status }) => (
  <span
    className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${
      STATUS_PILLS[status] || "border-zinc-700 bg-zinc-800 text-zinc-300"
    }`}
  >
    {(status || "PENDING").replace(/_/g, " ")}
  </span>
);

const formatRecordDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const currentFinancialYearStart = () => {
  const today = new Date();
  return today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1;
};
const formatCurrency = (amount) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
}).format(amount || 0);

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
  const [financialYear, setFinancialYear] = useState(currentFinancialYearStart);
  const [financialSummary, setFinancialSummary] = useState(null);
  const [financialLoading, setFinancialLoading] = useState(true);
  const [recordsModal, setRecordsModal] = useState(null);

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
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchClients();
  }, [fetchClients]);

  useEffect(() => {
    let active = true;
    setFinancialLoading(true);
    salesApi.get("/clients/financial-summary", { params: { fy: financialYear } })
      .then((res) => { if (active) setFinancialSummary(res.data); })
      .catch((err) => {
        console.error("Failed to fetch financial year summary:", err);
        if (active) setFinancialSummary(null);
      })
      .finally(() => { if (active) setFinancialLoading(false); });
    return () => { active = false; };
  }, [financialYear]);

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

  const modalType = recordsModal?.type;
  const modalColumns = useMemo(() => {
    if (modalType === "Tenders") {
      return [
        {
          key: "code",
          label: "Tender Code",
          render: (tender) => (
            <span className="font-mono text-xs text-zinc-200">{tender.code || "—"}</span>
          ),
        },
        { key: "title", label: "Tender Title" },
        { key: "clientEnquiryNo", label: "Client Enquiry No" },
        {
          key: "status",
          label: "Status",
          render: (tender) => <StatusChip status={tender.status} />,
        },
        {
          key: "createdAt",
          label: "Date",
          render: (tender) => formatRecordDate(tender.createdAt),
        },
      ];
    }

    return [
      {
        key: "projectCode",
        label: "Project Code",
        render: (project) => (
          <span className="font-mono text-xs text-zinc-200">
            {project.projectCode || "—"}
          </span>
        ),
      },
      { key: "projectName", label: "Project Name" },
      { key: "clientEnquiryNo", label: "Client Enquiry No" },
      {
        key: "status",
        label: "Status",
        render: (project) => <StatusChip status={project.status} />,
      },
      {
        key: "createdAt",
        label: "Date",
        render: (project) => formatRecordDate(project.createdAt),
      },
    ];
  }, [modalType]);

  const handleOpenRecord = (record) => {
    const directory = modalType === "Tenders" ? "tenders" : "projects";
    setRecordsModal(null);
    navigate(`/sales/${directory}?highlight=${record._id}`);
  };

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

  const clientTypeStats = [
    { key: "GOVT", label: "Government", count: counts.GOVT, color: "#38bdf8" },
    { key: "PVT", label: "Private", count: counts.PVT, color: "#34d399" },
    { key: "MAIN_CONTRACTOR", label: "Main contractors", count: counts.MAIN_CONTRACTOR, color: "#fbbf24" },
  ];
  let chartPosition = 0;
  const chartStops = clientTypeStats.map((item) => {
    const start = chartPosition;
    chartPosition += counts.ALL ? (item.count / counts.ALL) * 100 : 0;
    return `${item.color} ${start}% ${chartPosition}%`;
  });

  return (
    <main className="relative min-h-screen overflow-clip bg-zinc-950 text-zinc-100">
      {/* Ambient backdrop */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-48 left-1/2 h-[520px] w-[840px] -translate-x-1/2 rounded-full bg-sky-500/[0.06] blur-[130px]" />
        <div className="absolute inset-0 [background-image:linear-gradient(rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]" />
      </div>

      <Header eyebrow="CLIENT DIRECTORY" />

      <div className="relative mx-auto max-w-[1600px] px-5 py-7 sm:px-8 lg:px-10">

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
            Inspect each client's related tenders and projects, open their financial dashboard, and manage their Master Ledger.
          </p>
        </section>

        {!loading && counts.ALL > 0 && (
          <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 shadow-lg shadow-black/10 sm:p-6">
            <div className="mb-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400">Client overview</p>
              <h2 className="mt-1 text-base font-semibold text-zinc-100">Clients by type</h2>
              <p className="mt-1 text-xs text-zinc-500">Distribution of the {counts.ALL} registered clients.</p>
            </div>
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
              <div
                role="img"
                aria-label={`Client type distribution: ${clientTypeStats.map((item) => `${item.label} ${item.count}`).join(", ")}`}
                className="relative h-36 w-36 shrink-0 rounded-full"
                style={{ background: `conic-gradient(${chartStops.join(", ")})` }}
              >
                <div className="absolute inset-[15px] flex flex-col items-center justify-center rounded-full border border-zinc-800 bg-zinc-950">
                  <span className="text-3xl font-semibold tabular-nums text-white">{counts.ALL}</span>
                  <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Clients</span>
                </div>
              </div>
              <div className="grid w-full gap-3 sm:grid-cols-3">
                {clientTypeStats.map((item) => (
                  <div key={item.key} className="rounded-xl border border-zinc-800 bg-zinc-950/70 px-3.5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-xs font-medium text-zinc-400">{item.label}</span>
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-xl font-semibold tabular-nums text-zinc-100">{item.count}</span>
                      <span className="text-[11px] tabular-nums text-zinc-500">{Math.round((item.count / counts.ALL) * 100)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 shadow-lg shadow-black/10 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400">Financial overview</p>
              <h2 className="mt-1 text-base font-semibold text-zinc-100">Client ledger activity</h2>
              <p className="mt-1 text-xs text-zinc-500">Recorded client billings and receipts. This is not a profit calculation.</p>
            </div>
            <label className="flex items-center gap-2 text-xs text-zinc-500">
              Financial year
              <select
                value={financialYear}
                onChange={(event) => setFinancialYear(Number(event.target.value))}
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs font-medium text-zinc-200 outline-none focus:border-emerald-500/50"
              >
                {Array.from({ length: 5 }, (_, offset) => currentFinancialYearStart() - offset).map((year) => (
                  <option key={year} value={year}>FY {year}-{String(year + 1).slice(-2)}</option>
                ))}
              </select>
            </label>
          </div>
          {financialLoading ? (
            <p className="mt-5 text-sm text-zinc-500">Loading ledger summary…</p>
          ) : financialSummary ? (
            <>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {[
                  { label: "Value delivered this FY", value: financialSummary.delivered, tone: "text-sky-300" },
                  { label: "Payments received this FY", value: financialSummary.received, tone: "text-emerald-300" },
                  { label: "Outstanding at FY end", value: financialSummary.outstandingAtYearEnd, tone: "text-amber-300" },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-zinc-800 bg-zinc-950/70 px-4 py-3.5">
                    <p className="text-[11px] font-medium text-zinc-500">{item.label}</p>
                    <p className={`mt-2 text-xl font-semibold tabular-nums ${item.tone}`}>{formatCurrency(item.value)}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-semibold text-zinc-200">Financial year comparison</h3>
                    <p className="mt-1 text-[10px] text-zinc-500">Relative amounts across the selected reporting period</p>
                  </div>
                  <span className="rounded-full border border-zinc-800 px-2.5 py-1 text-[10px] font-semibold text-zinc-500">
                    INR
                  </span>
                </div>
                {(() => {
                  const metrics = [
                    { label: "Value delivered", value: Number(financialSummary.delivered) || 0, color: "from-sky-500 to-cyan-300", text: "text-sky-300" },
                    { label: "Payments received", value: Number(financialSummary.received) || 0, color: "from-emerald-500 to-teal-300", text: "text-emerald-300" },
                    { label: "Outstanding at year end", value: Number(financialSummary.outstandingAtYearEnd) || 0, color: "from-amber-500 to-yellow-300", text: "text-amber-300" },
                  ];
                  const maximum = Math.max(...metrics.map((metric) => Math.abs(metric.value)), 1);
                  return (
                    <div className="space-y-4" role="img" aria-label={`Bar chart comparing financial year amounts: ${metrics.map((metric) => `${metric.label} ${formatCurrency(metric.value)}`).join(", ")}`}>
                      {metrics.map((metric) => {
                        const width = metric.value === 0 ? 0 : Math.max((Math.abs(metric.value) / maximum) * 100, 1.5);
                        return (
                          <div key={metric.label} className="grid grid-cols-[130px_minmax(0,1fr)_110px] items-center gap-3 sm:grid-cols-[170px_minmax(0,1fr)_140px]">
                            <span className="truncate text-[11px] font-medium text-zinc-400">{metric.label}</span>
                            <div className="h-3 overflow-hidden rounded-full bg-zinc-800/80">
                              <div
                                className={`h-full rounded-full bg-gradient-to-r ${metric.color} transition-[width] duration-500`}
                                style={{ width: `${width}%` }}
                              />
                            </div>
                            <span className={`text-right text-xs font-semibold tabular-nums ${metric.text}`}>{formatCurrency(metric.value)}</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </>

          ) : (
            <p className="mt-5 text-sm text-zinc-500">Ledger summary is unavailable right now.</p>
          )}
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
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${isActive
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

        {/* Client Directory Table */}
        <section className="mt-6">
          {!loading && clients.length === 0 ? (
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
          ) : !loading && filteredClients.length === 0 ? (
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
            <DataTable
              caption="Client directory"
              rows={filteredClients}
              loading={loading}
              skeletonRows={6}
              empty="No clients found."
              topScrollbar
              stickyFirstColumn
              columns={[
                {
                  key: "name",
                  label: "Client",
                  render: (client) => (
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-400">
                        <Building2 size={16} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-zinc-100">
                          {client.name}
                        </span>
                        {/* <span className="block truncate text-xs text-zinc-500">
                          {client.code || "Master ledger linked"}
                        </span> */}
                      </span>
                    </div>
                  ),
                },
                {
                  key: "type",
                  label: "Type",
                  render: (client) => (
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] ${TYPE_STYLES[client.type] ||
                        "border-zinc-700 bg-zinc-800 text-zinc-300"
                        }`}
                    >
                      {TYPE_LABELS[client.type] || client.type || "Client"}
                    </span>
                  ),
                },
                {
                  key: "contact",
                  label: "Contact",
                  render: (client) => (
                    <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                      <Phone size={12} className="text-zinc-500" />
                      {client.contactNo || "No contact number"}
                    </span>
                  ),
                },
                {
                  key: "ceo",
                  label: "Organisation CEO",
                  render: (client) => (
                    <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                      <UserCheck size={12} className="text-zinc-500" />
                      {client.organisationCEO || "—"}
                    </span>
                  ),
                },
                {
                  key: "docs",
                  label: "Documents",
                  align: "center",
                  render: (client) => {
                    const docsCount = client.clientDocs?.length || 0;

                    return (
                      <button
                        type="button"
                        onClick={() => setDocClientId(client._id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 text-[11px] font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
                      >
                        <Paperclip size={11} />
                        {docsCount} {docsCount === 1 ? "doc" : "docs"}
                      </button>
                    );
                  },
                },
                {
                  key: "tenders",
                  label: "Tenders",
                  render: (client) => (
                    <button
                      type="button"
                      onClick={() =>
                        setRecordsModal({ client, type: "Tenders" })
                      }
                      className="rounded-lg bg-blue-500/10 px-3 py-1.5 text-sm font-medium text-blue-400 transition hover:bg-blue-500/20"
                    >
                      {client.tenderCount ?? 0} Tenders
                    </button>
                  ),
                },
                {
                  key: "projects",
                  label: "Projects",
                  render: (client) => (
                    <button
                      type="button"
                      onClick={() =>
                        setRecordsModal({ client, type: "Projects" })
                      }
                      className="rounded-lg bg-emerald-500/10 px-3 py-1.5 text-sm font-medium text-emerald-400 transition hover:bg-emerald-500/20"
                    >
                      {client.projectCount ?? 0} Projects
                    </button>
                  ),
                },
                {
                  key: "actions",
                  label: "Actions",
                  align: "right",
                  render: (client) => (
                    <button
                      type="button"
                      onClick={() => navigate(`/sales/clients/${client._id}`)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 transition hover:text-sky-300"
                    >
                      Open Dashboard
                      <ArrowUpRight size={14} />
                    </button>
                  ),
                },
              ]}
            />
          )}

          <div className="mt-8 flex justify-end border-t border-zinc-800 pt-5">
            <CeoAccessLink />
          </div>

          {recordsModal && (
            <ClientRecordsModal
              key={`${recordsModal.client._id}-${recordsModal.type}`}
              client={recordsModal.client}
              type={recordsModal.type}
              endpoint={`/clients/${recordsModal.client._id}/${recordsModal.type.toLowerCase()}`}
              columns={modalColumns}
              onClose={() => setRecordsModal(null)}
              onRowClick={handleOpenRecord}
            />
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
