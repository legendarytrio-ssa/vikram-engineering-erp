import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Eye,
  FilePlus2,
  FolderPlus,
  Handshake,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Send,
  Settings2,
  X,
  XCircle,
} from "lucide-react";

import Header from "../components/landing/Header";
import LostBidModal from "../components/LostBidModal";
import {
  AttachmentPanel,
  DocumentTable,
  EmptyState,
  LoadingChip,
  SearchField,
  StatusPill,
  TenderDrawer,
} from "../components/SalesPrimitives";
import { statusLabel } from "../components/salesStatus";
import useSalesWorkspace from "../hooks/useSalesWorkspace";
import salesApi from "../services/salesApi";

const STORAGE_KEY = "sales_tender_directory_test_state";

const DOC_GROUPS = [
  {
    key: "tenderDocs",
    label: "Tender documents",
    empty: "No tender documents attached.",
  },
  {
    key: "poDocs",
    label: "Purchase orders",
    empty: "No purchase order documents uploaded yet.",
  },
];

const loadTestState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      deals: parsed.deals || {},
      negotiations: parsed.negotiations || {},
      edits: parsed.edits || {},
    };
  } catch {
    return { deals: {}, negotiations: {}, edits: {} };
  }
};

const saveTestState = (state) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // test-only persistence; ignore storage failures
  }
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatQuotedPrice = (value, fallback = "") => {
  const raw = String(value ?? "").trim();
  if (!raw) return fallback;
  const digits = raw.replace(/[^\d.]/g, "");
  if (!digits) return raw;
  const [whole = "", decimal = ""] = digits.split(".");
  if (!whole && !decimal) return raw;
  const number = Number(whole || "0");
  if (!Number.isFinite(number)) return raw;
  const formattedWhole = number.toLocaleString("en-IN");
  return `₹ ${decimal ? `${formattedWhole}.${decimal}` : formattedWhole}`;
};

const displayStatus = (tender, dealState) => {
  if (!tender) return "PENDING";
  if (tender.status === "REJECTED") return "REJECTED";
  if (tender.status === "LIVE") return "LIVE";
  if (tender.status === "CEO_APPROVED") return "CEO_APPROVED";
  if (tender.status === "PO_ISSUED") return "PO_ISSUED";
  if (tender.status === "APPLIED") return "APPLIED";
  // Test-only fallback for local deal state before backend persistence.
  if (dealState === "ACCEPTED" && tender.status === "PENDING") return "APPLIED";
  return tender.status || "PENDING";
};

function ReadOnlyModal({ tender, deal, onClose, onView, onDownload }) {
  if (!tender) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="overlay-in absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
              Tender details (read only)
            </p>
            <h2 className="mt-1 text-base font-semibold text-zinc-100">
              {tender.title || "Untitled tender"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-2 text-zinc-400 hover:text-zinc-100"
          >
            <X size={15} />
          </button>
        </div>

        <div className="max-h-[72vh] space-y-5 overflow-y-auto p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3">
              <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                Tender No
              </p>
              <p className="mt-1 font-mono text-sm text-zinc-200">{tender.code}</p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3">
              <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                Client
              </p>
              <p className="mt-1 text-sm text-zinc-200">
                {tender.client?.name || "Unknown client"}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3">
              <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                Date
              </p>
              <p className="mt-1 text-sm text-zinc-200">{formatDate(tender.createdAt)}</p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3">
              <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                Status
              </p>
              <div className="mt-2">
                <StatusPill status={displayStatus(tender, deal)} />
              </div>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3 sm:col-span-2">
              <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                Description
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-zinc-300">
                {tender.description || "No description provided."}
              </p>
            </div>
          </div>

          {DOC_GROUPS.map((group) => {
            const docs = tender[group.key] || [];
            return (
              <div key={group.key} className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
                    {group.label}
                  </p>
                  <span className="rounded-full border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[10px] tabular-nums text-zinc-500">
                    {docs.length}
                  </span>
                </div>
                <DocumentTable
                  docs={docs}
                  caption={`${group.label} (read only)`}
                  empty={group.empty}
                  onView={onView}
                  onDownload={onDownload}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function EditModal({
  tender,
  busyKey,
  onClose,
  onSave,
  onAddFile,
  onDeleteFile,
  onDownload,
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [draftKey, setDraftKey] = useState(null);

  const tenderKey = tender?._id || null;
  if (tender && tenderKey !== draftKey) {
    setDraftKey(tenderKey);
    setTitle(tender.title || "");
    setDescription(tender.description || "");
  }
  if (!tender && draftKey !== null) {
    setDraftKey(null);
    setTitle("");
    setDescription("");
  }

  if (!tender) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="overlay-in absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
              Edit tender
            </p>
            <h2 className="mt-1 text-base font-semibold text-zinc-100">{tender.code}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-2 text-zinc-400 hover:text-zinc-100"
          >
            <X size={15} />
          </button>
        </div>

        <div className="max-h-[72vh] space-y-5 overflow-y-auto p-5">
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Tender details / title
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-500/50"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="w-full resize-y rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-500/50"
              />
            </div>
            <p className="text-[11px] leading-5 text-zinc-500">
              Title and description changes are saved to the shared tender record.
              Document add/delete actions use the existing backend routes immediately.
            </p>
          </div>

          <div className="border-t border-zinc-800 pt-4">
            <AttachmentPanel
              title="Tender documents"
              docs={tender.tenderDocs || []}
              uploading={busyKey === `tender-files-${tender._id}`}
              emptyHint="Add the tender brief, BOQ, or bid documents to keep this record complete."
              onChange={(event) => onAddFile(event, tender._id)}
              onDownload={onDownload}
              onDelete={(doc) => onDeleteFile(tender._id, doc.key)}
            />
          </div>

          <div className="space-y-4 border-t border-zinc-800 pt-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
                Other tender documents
              </p>
            </div>
            <DocumentTable
              docs={tender.poDocs || []}
              caption="Purchase orders (read only)"
              empty="No purchase order documents uploaded yet."
              onDownload={onDownload}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-zinc-800 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-800"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() =>
              onSave({ title: title.trim(), description: description.trim() })
            }
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            <Save size={14} /> Save details
          </button>
        </div>
      </div>
    </div>
  );
}

function NegotiationModal({ tender, projects, negotiation, onClose, onSave }) {
  const existing = negotiation || {};
  const [savedOffers, setSavedOffers] = useState({});
  const [drafts, setDrafts] = useState({});
  const [draftKey, setDraftKey] = useState(null);

  const tenderKey = tender?._id || null;
  if (tender && tenderKey !== draftKey) {
    setDraftKey(tenderKey);
    setSavedOffers(existing.offers || {});
    setDrafts({});
  }
  if (!tender && draftKey !== null) {
    setDraftKey(null);
    setSavedOffers({});
    setDrafts({});
  }

  if (!tender) return null;

  const dummyItems = [
    {
      id: "item-1",
      lineItem: tender.title || "Primary line item",
      lastQuotedPrice: existing.offers?.["item-1"]?.lastQuotedPrice || "₹ 12,50,000",
      source: "Dummy (test)",
    },
    {
      id: "item-2",
      lineItem: `${tender.client?.name || "Client"} scope / supply`,
      lastQuotedPrice: existing.offers?.["item-2"]?.lastQuotedPrice || "₹ 4,80,000",
      source: projects[0]?.projectCode
        ? `Ref: ${projects[0].projectCode}`
        : "Dummy (test)",
    },
  ];

  const saveItem = (itemId) => {
    const raw = drafts[itemId] ?? "";
    const trimmed = raw.trim();
    if (!trimmed) return;

    const formatted = formatQuotedPrice(trimmed, trimmed);
    const nextOffers = {
      ...savedOffers,
      [itemId]: {
        newOffer: formatted,
        lastQuotedPrice: formatted,
      },
    };

    setSavedOffers(nextOffers);
    setDrafts((prev) => ({ ...prev, [itemId]: "" }));
    onSave({ offers: nextOffers }, { close: false });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="overlay-in absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div className="relative z-10 w-full max-w-4xl overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-400">
              Negotiation window (test)
            </p>
            <h2 className="mt-1 text-base font-semibold text-zinc-100">
              {tender.code} · {tender.title}
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Dummy line items for test. Save per item; values persist locally after refresh.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-2 text-zinc-400 hover:text-zinc-100"
          >
            <X size={15} />
          </button>
        </div>

        <div className="erp-scrollbar overflow-x-auto p-5">
          <table className="w-full min-w-[820px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-950/70">
                <th className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                  Line-Item Details
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                  Last Quoted Price
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                  New Offer
                </th>
              </tr>
            </thead>
            <tbody>
              {dummyItems.map((item) => {
                const current = savedOffers[item.id] || {};
                const lastQuoted = formatQuotedPrice(
                  current.lastQuotedPrice || item.lastQuotedPrice,
                  item.lastQuotedPrice,
                );
                const draft = drafts[item.id] ?? "";

                return (
                  <tr
                    key={item.id}
                    className="border-b border-zinc-800/60 align-top last:border-0"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-zinc-100">{item.lineItem}</p>
                      <p className="mt-1 text-xs text-zinc-500">{item.source}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 py-2 font-medium text-amber-300">
                        {lastQuoted}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <textarea
                        value={draft}
                        onChange={(e) =>
                          setDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            saveItem(item.id);
                          }
                        }}
                        rows={2}
                        placeholder="Type new offer (e.g. 1250000)"
                        className="w-full resize-y rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-amber-500/50"
                      />
                      <div className="mt-2 flex items-center justify-between gap-3">
                        <p className="text-[11px] text-zinc-500">
                          Press Enter or Save to update. Shift+Enter for a new line.
                        </p>
                        <button
                          type="button"
                          onClick={() => saveItem(item.id)}
                          disabled={!draft.trim()}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-[11px] font-semibold text-amber-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Save size={12} /> Save
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end gap-2 border-t border-zinc-800 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TenderDirectory() {
  const {
    tenders,
    projects,
    tendersLoading,
    loadError,
    isRefreshing,
    activeTender,
    busyKey,
    poFileSelections,
    projectDocSelections,
    lostBidTender,
    lostBidError,
    dealByTender,
    setActiveTenderId,
    refresh,
    handleDownloadFile,
    handleAddTenderFile,
    handleDeleteTenderFile,
    handlePoFileChange,
    handleSendToCEO,
    handleAcceptDeal,
    handleProjectDocChange,
    handleInitiateProject,
    openLostBidModal,
    cancelLostBid,
    confirmLostBid,
    setTenders,
  } = useSalesWorkspace();

  const [searchParams, setSearchParams] = useSearchParams();
  const highlightId = searchParams.get("highlight");

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [viewTender, setViewTender] = useState(null);
  const [editTender, setEditTender] = useState(null);
  const [negotiationTender, setNegotiationTender] = useState(null);
  const [actionTender, setActionTender] = useState(null);
  const [actionError, setActionError] = useState("");

  const [testState, setTestState] = useState(loadTestState);

  useEffect(() => {
    saveTestState(testState);
  }, [testState]);

  useEffect(() => {
    if (!highlightId || tendersLoading) return;
    document
      .querySelector('[data-highlight-row="true"]')
      ?.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
  }, [highlightId, tendersLoading]);

  const clearHighlight = () => {
    if (!searchParams.has("highlight")) return;
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("highlight");
    setSearchParams(nextParams, { replace: true });
  };

  const getDeal = (tender) => {
    if (!tender) return null;
    if (tender.status === "REJECTED") return "REJECTED";
    if (["APPLIED", "PO_ISSUED", "CEO_APPROVED", "LIVE"].includes(tender.status)) {
      return "ACCEPTED";
    }
    return dealByTender?.[tender._id] || testState.deals?.[tender._id] || null;
  };

  const mergedTenders = useMemo(
    () =>
      tenders.map((tender) => {
        const edit = testState.edits?.[tender._id];
        return edit ? { ...tender, ...edit } : tender;
      }),
    [tenders, testState.edits],
  );

  const filteredTenders = useMemo(() => {
    const term = query.trim().toLowerCase();

    return mergedTenders.filter((tender) => {
      const dStatus = displayStatus(tender, getDeal(tender));
      if (statusFilter !== "ALL" && dStatus !== statusFilter) return false;
      if (!term) return true;

      return (
        (tender.title || "").toLowerCase().includes(term) ||
        (tender.code || "").toLowerCase().includes(term) ||
        (tender.client?.name || "").toLowerCase().includes(term)
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mergedTenders, query, statusFilter, testState.deals, dealByTender]);

  const chips = useMemo(() => {
    const counts = { ALL: mergedTenders.length };
    mergedTenders.forEach((tender) => {
      const key = displayStatus(tender, getDeal(tender));
      counts[key] = (counts[key] || 0) + 1;
    });

    return [
      { key: "ALL", label: "All tenders", count: counts.ALL || 0 },
      ...Object.keys(counts)
        .filter((key) => key !== "ALL")
        .map((key) => ({ key, label: statusLabel(key), count: counts[key] })),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mergedTenders, testState.deals, dealByTender]);

  const selectedViewTender =
    mergedTenders.find((tender) => tender._id === viewTender?._id) || viewTender;
  const selectedEditTender =
    mergedTenders.find((tender) => tender._id === editTender?._id) || editTender;
  const selectedActionTender =
    mergedTenders.find((tender) => tender._id === actionTender?._id) || actionTender;

  const handleDownloadTenderDoc = (doc) =>
    handleDownloadFile("tenders", doc.key, doc.originalName);

  const handleViewTenderDoc = async (doc) => {
    try {
      const res = await salesApi.get("/tenders/view-file", {
        params: { fileKey: doc.key, originalName: doc.originalName },
      });
      window.open(res.data.url, "_blank", "noopener,noreferrer");
    } catch (error) {
      console.error("Failed to fetch secure view link", error);
    }
  };

  const handleSaveEdit = async (patch) => {
    if (!editTender) return;
    try {
      const res = await salesApi.patch(`/tenders/${editTender._id}`, patch);
      const updatedTender = res.data.tender;
      setTenders((previous) => previous.map((tender) =>
        tender._id === updatedTender._id ? updatedTender : tender,
      ));
      setTestState((previous) => {
        const edits = { ...previous.edits };
        delete edits[editTender._id];
        return { ...previous, edits };
      });
      setEditTender(null);
    } catch (error) {
      console.error("Failed to save tender details", error);
      window.alert(error.response?.data?.error || "Could not save tender details. Please try again.");
    }
  };

  const handleDealAccepted = async (tender) => {
    setActionError("");
    try {
      await handleAcceptDeal(tender._id);
      setTestState((previous) => ({
        ...previous,
        deals: { ...previous.deals, [tender._id]: "ACCEPTED" },
      }));
      setActionTender(null);
    } catch (err) {
      setActionError(
        err.response?.data?.error || "Could not mark this deal as accepted. Please try again.",
      );
    }
  };

  const handleDealRejected = (tender) => {
    setActionError("");
    openLostBidModal(tender);
  };

  const handleSendForApproval = (tender) => {
    setActionError("");
    if (tender.status !== "APPLIED") {
      setActionError(
        "Send for Approval is available only after the deal is accepted (APPLIED).",
      );
      return;
    }
    setActiveTenderId(tender._id);
  };

  const handleSaveNegotiation = (payload, options = {}) => {
    if (!negotiationTender) return;
    setTestState((previous) => ({
      ...previous,
      negotiations: {
        ...previous.negotiations,
        [negotiationTender._id]: payload,
      },
    }));
    if (options.close !== false) {
      setNegotiationTender(null);
    }
  };

  const columns = [
    {
      key: "sl",
      label: "SL No.",
      width: "72px",
      render: (_row, index) => (
        <span className="text-xs tabular-nums text-zinc-500">{index + 1}</span>
      ),
    },
    {
      key: "details",
      label: "Tender Details",
      render: (tender) => (
        <div className="min-w-[220px]">
          <p className="font-medium text-zinc-100">
            {tender.title || "Untitled tender"}
          </p>
          <p className="mt-1 line-clamp-2 text-xs leading-5 text-zinc-500">
            {tender.description || "No description"}
          </p>
        </div>
      ),
    },
    {
      key: "code",
      label: "Tender No",
      render: (tender) => (
        <span className="font-mono text-xs text-zinc-300">{tender.code || "—"}</span>
      ),
    },
    {
      key: "client",
      label: "Client",
      render: (tender) => (
        <span className="text-sm text-zinc-300">
          {tender.client?.name || "Unknown client"}
        </span>
      ),
    },
    {
      key: "date",
      label: "Date",
      render: (tender) => (
        <span className="text-xs text-zinc-400">{formatDate(tender.createdAt)}</span>
      ),
    },
    {
      key: "view",
      label: "View Details",
      render: (tender) => (
        <button
          type="button"
          onClick={() => setViewTender(tender)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 transition hover:border-sky-500/40 hover:text-sky-300"
        >
          <Eye size={12} /> View
        </button>
      ),
    },
    {
      key: "takeAction",
      label: "Take Action",
      width: "170px",
      render: (tender) => {
        const hasPendingAction =
          tender.status === "PENDING" || tender.status === "APPLIED" || tender.status === "CEO_APPROVED";

        return (
          <button
            type="button"
            onClick={() => setActionTender(tender)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/10 px-3.5 py-2 text-xs font-semibold text-violet-300 transition hover:border-violet-400/50 hover:bg-violet-500/15 hover:text-violet-200"
          >
            <Settings2 size={14} />
            Manage
            <ArrowUpRight size={13} />
            {hasPendingAction && (
              <span
                className="ml-0.5 h-1.5 w-1.5 rounded-full bg-amber-400"
                title="Action required"
              />
            )}
          </button>
        );
      },
    },
    {
      key: "status",
      label: "Status",
      render: (tender) => (
        <StatusPill status={displayStatus(tender, getDeal(tender))} />
      ),
    },
    {
      key: "sendApproval",
      label: "Send For Approval",
      align: "right",
      render: (tender) => {
        const canSend = tender.status === "APPLIED";
        const isSent = ["PO_ISSUED", "CEO_APPROVED", "LIVE"].includes(tender.status);

        return (
          <button
            type="button"
            onClick={() => handleSendForApproval(tender)}
            disabled={!canSend || isSent}
            title={
              isSent
                ? "Already sent for approval"
                : canSend
                  ? "Open PO submission to send to CEO"
                  : "Available after the deal is accepted"
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
          >
            <Send size={12} />
            {isSent ? "Sent" : "Send For Approval"}
          </button>
        );
      },
    },
  ];

  return (
    <main className="relative min-h-screen overflow-hidden bg-zinc-950 text-zinc-100">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-48 left-1/2 h-[520px] w-[840px] -translate-x-1/2 rounded-full bg-emerald-500/[0.06] blur-[130px]" />
        <div className="absolute inset-0 [background-image:linear-gradient(rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]" />
      </div>

      <div className="relative mx-auto max-w-[1600px] px-5 py-7 sm:px-8 lg:px-10">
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
              <RefreshCw
                size={15}
                className={isRefreshing ? "animate-spin" : ""}
              />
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
          <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400">
            Track tenders, review details, handle negotiation/deal actions, and send
            Live tenders for approval.
          </p>
        </section>

        {(loadError || actionError) && (
          <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/5 px-4 py-3">
            <div className="flex items-center gap-2.5 text-sm text-rose-300">
              <AlertTriangle size={16} />
              {actionError ||
                "Couldn't load tenders. Check your connection and try again."}
            </div>
            {loadError && (
              <button
                type="button"
                onClick={refresh}
                className="shrink-0 rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/10"
              >
                Retry
              </button>
            )}
          </div>
        )}

        <section className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search title, tender no, or client…"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            {chips.map((chip) => {
              const isActive = statusFilter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setStatusFilter(chip.key)}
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
                    {chip.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-zinc-200">
              All tender records
            </h2>
            {tendersLoading ? (
              <LoadingChip label="Loading tenders…" />
            ) : (
              <span className="text-xs tabular-nums text-zinc-500">
                {filteredTenders.length} of {mergedTenders.length}
              </span>
            )}
          </div>

          {!tendersLoading && mergedTenders.length === 0 ? (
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
                  <FilePlus2 size={14} /> Add Tender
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
                    setStatusFilter("ALL");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-zinc-100"
                >
                  <X size={13} /> Clear filters
                </button>
              }
            />
          ) : (
            <div className="erp-scrollbar overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/50 shadow-lg shadow-black/10">
              <table className="w-full min-w-[1400px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 bg-zinc-950/70">
                    {columns.map((col) => (
                      <th
                        key={col.key}
                        className={`px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500 ${
                          col.align === "right" ? "text-right" : "text-left"
                        }`}
                        style={col.width ? { width: col.width } : undefined}
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tendersLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="border-b border-zinc-800/60">
                        {columns.map((col) => (
                          <td key={col.key} className="px-4 py-3">
                            <div className="skeleton h-3 w-full max-w-[160px] rounded-full bg-zinc-800/70" />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : (
                    filteredTenders.map((tender, index) => (
                      <tr
                        key={tender._id}
                        data-highlight-row={highlightId === tender._id ? "true" : undefined}
                        onAnimationEnd={
                          highlightId === tender._id
                            ? (event) => {
                                if (event.animationName === "directory-row-highlight") {
                                  clearHighlight();
                                }
                              }
                            : undefined
                        }
                        className={`border-b border-zinc-800/60 align-top transition hover:bg-zinc-800/25 last:border-0 ${
                          highlightId === tender._id ? "directory-row-highlight" : ""
                        }`}
                      >
                        {columns.map((col) => (
                          <td
                            key={col.key}
                            className={`px-4 py-3 align-top ${
                              col.align === "right" ? "text-right" : "text-left"
                            }`}
                          >
                            {col.render(tender, index)}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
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

      {selectedActionTender && (() => {
        const tender = selectedActionTender;
        const status = tender.status || "PENDING";
        const deal = getDeal(tender);
        const isBidding = status === "PENDING";
        const canAcceptDeal = isBidding && !deal;
        const isApplied = status === "APPLIED";
        const isPoIssued = status === "PO_ISSUED";
        const isCeoApproved = status === "CEO_APPROVED";
        const isLive = status === "LIVE";
        const isRejected = status === "REJECTED";
        const canNegotiate = isApplied || isLive;

        const cardClass =
          "flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4 transition hover:border-zinc-700 sm:p-5";
        const actionButtonClass =
          "inline-flex w-full items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40";

        return (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <button
              type="button"
              aria-label="Close action panel"
              onClick={() => setActionTender(null)}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            />
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="action-panel-title"
              className="relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-zinc-800 bg-zinc-900 shadow-2xl shadow-black/50"
            >
              <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-zinc-800 bg-zinc-900/95 px-5 py-5 backdrop-blur sm:px-7">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-400">
                    Tender action centre
                  </p>
                  <h2 id="action-panel-title" className="mt-1 truncate text-lg font-semibold text-zinc-100">
                    {tender.title || "Untitled tender"}
                  </h2>
                  <p className="mt-1 text-xs text-zinc-500">
                    {tender.code} <span className="mx-1.5 text-zinc-700">·</span>{" "}
                    {tender.client?.name || "Unknown client"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActionTender(null)}
                  className="shrink-0 rounded-xl border border-zinc-800 bg-zinc-950/70 p-2 text-zinc-400 transition hover:border-zinc-700 hover:text-white"
                  aria-label="Close"
                >
                  <X size={16} />
                </button>
              </header>

              <div className="space-y-5 p-5 sm:p-7">
                {actionError && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
                    {actionError}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/50 px-4 py-3">
                  <div>
                    <p className="text-xs font-medium text-zinc-300">Current workflow status</p>
                    <p className="mt-1 text-[11px] text-zinc-500">
                      Choose an operation below to manage this tender.
                    </p>
                  </div>
                  <StatusPill status={displayStatus(tender, deal)} />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <article className={cardClass}>
                    <div className="flex items-start gap-3">
                      <span className="rounded-xl bg-sky-500/10 p-2.5 text-sky-400">
                        <Pencil size={17} />
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold text-zinc-100">Tender details</h3>
                        <p className="mt-1 text-xs leading-5 text-zinc-500">
                          Edit title, description, and documents.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActionTender(null);
                        setEditTender(tender);
                      }}
                      className={`${actionButtonClass} border border-sky-500/30 bg-sky-500/10 text-sky-300 hover:bg-sky-500/15`}
                    >
                      <Pencil size={13} /> Edit & Save
                    </button>
                  </article>

                  <article className={cardClass}>
                    <div className="flex items-start gap-3">
                      <span className="rounded-xl bg-amber-500/10 p-2.5 text-amber-400">
                        <Handshake size={17} />
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold text-zinc-100">Negotiation</h3>
                        <p className="mt-1 text-xs leading-5 text-zinc-500">
                          Review line items and record revised offers.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActionTender(null);
                        setNegotiationTender(tender);
                      }}
                      disabled={!canNegotiate}
                      title={
                        canNegotiate
                          ? "Open negotiation window"
                          : "Available after the deal is accepted"
                      }
                      className={`${actionButtonClass} border border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/15`}
                    >
                      <Handshake size={13} /> Open negotiation
                    </button>
                    {!canNegotiate && (
                      <p className="text-[10px] text-zinc-600">
                        Available after the deal is accepted.
                      </p>
                    )}
                  </article>

                  {canAcceptDeal && (
                    <>
                      <article className={cardClass}>
                        <div className="flex items-start gap-3">
                          <span className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-400">
                            <CheckCircle2 size={17} />
                          </span>
                          <div>
                            <h3 className="text-sm font-semibold text-zinc-100">Deal accepted</h3>
                            <p className="mt-1 text-xs leading-5 text-zinc-500">
                              Confirm that the bid was won. PO upload and CEO submission open next.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDealAccepted(tender)}
                          disabled={busyKey === `accept-${tender._id}`}
                          className={`${actionButtonClass} border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15`}
                        >
                          {busyKey === `accept-${tender._id}` ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <CheckCircle2 size={13} />
                          )}
                          Mark as accepted
                        </button>
                      </article>

                      <article className={cardClass}>
                        <div className="flex items-start gap-3">
                          <span className="rounded-xl bg-rose-500/10 p-2.5 text-rose-400">
                            <XCircle size={17} />
                          </span>
                          <div>
                            <h3 className="text-sm font-semibold text-zinc-100">Deal rejected</h3>
                            <p className="mt-1 text-xs leading-5 text-zinc-500">
                              Record this tender as a rejected or lost bid.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActionTender(null);
                            handleDealRejected(tender);
                          }}
                          className={`${actionButtonClass} border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/15`}
                        >
                          <XCircle size={13} /> Mark as rejected
                        </button>
                      </article>
                    </>
                  )}

                  {isApplied && (
                    <article className={`${cardClass} sm:col-span-2`}>
                      <div className="flex items-start gap-3">
                        <span className="rounded-xl bg-violet-500/10 p-2.5 text-violet-400">
                          <Send size={17} />
                        </span>
                        <div>
                          <h3 className="text-sm font-semibold text-zinc-100">
                            Send PO package to CEO
                          </h3>
                          <p className="mt-1 text-xs leading-5 text-zinc-500">
                            Upload the winning PO and send it with the tender documents for CEO approval.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActionTender(null);
                          handleSendForApproval(tender);
                        }}
                        className={`${actionButtonClass} border border-violet-500/30 bg-violet-500/10 text-violet-300 hover:bg-violet-500/15`}
                      >
                        <Send size={13} /> Upload PO &amp; send for approval
                      </button>
                    </article>
                  )}

                  {isPoIssued && (
                    <article className={`${cardClass} sm:col-span-2`}>
                      <div className="flex items-start gap-3">
                        <span className="rounded-xl bg-amber-500/10 p-2.5 text-amber-400">
                          <ClipboardList size={17} />
                        </span>
                        <div>
                          <h3 className="text-sm font-semibold text-zinc-100">
                            Awaiting CEO approval
                          </h3>
                          <p className="mt-1 text-xs leading-5 text-zinc-500">
                            The PO and tender documents are with the CEO. Project initiation opens once approved.
                          </p>
                        </div>
                      </div>
                    </article>
                  )}

                  {isCeoApproved && (
                    <article className={`${cardClass} sm:col-span-2`}>
                      <div className="flex items-start gap-3">
                        <span className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-400">
                          <FolderPlus size={17} />
                        </span>
                        <div>
                          <h3 className="text-sm font-semibold text-zinc-100">
                            Initiate project
                          </h3>
                          <p className="mt-1 text-xs leading-5 text-zinc-500">
                            Upload the required project documents to create the project and move this tender to Live.
                          </p>
                        </div>
                      </div>
                      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-zinc-950 px-3 py-3 text-xs font-medium text-zinc-300 transition hover:border-emerald-500/50">
                        <FilePlus2 size={14} className="text-emerald-400" />
                        {(projectDocSelections[tender._id] || []).length > 0
                          ? `${projectDocSelections[tender._id].length} file(s) selected`
                          : "Choose project documents"}
                        <input
                          type="file"
                          multiple
                          className="hidden"
                          onChange={(event) => handleProjectDocChange(event, tender._id)}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => handleInitiateProject(tender._id)}
                        disabled={busyKey === `convert-${tender._id}`}
                        className={`${actionButtonClass} border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15`}
                      >
                        {busyKey === `convert-${tender._id}` ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <CheckCircle2 size={13} />
                        )}
                        Create project &amp; go Live
                      </button>
                    </article>
                  )}

                  {(isLive || isRejected) && (
                    <article className={`${cardClass} sm:col-span-2`}>
                      <div className="flex items-start gap-3">
                        <span
                          className={`rounded-xl p-2.5 ${
                            isRejected
                              ? "bg-rose-500/10 text-rose-400"
                              : "bg-teal-500/10 text-teal-400"
                          }`}
                        >
                          {isRejected ? <XCircle size={17} /> : <CheckCircle2 size={17} />}
                        </span>
                        <div>
                          <h3 className="text-sm font-semibold text-zinc-100">
                            {isRejected ? "Bid lost" : "Live project"}
                          </h3>
                          <p className="mt-1 text-xs leading-5 text-zinc-500">
                            {isRejected
                              ? "This tender is marked as rejected."
                              : "Project created. Deal options are closed and the tender is Live."}
                          </p>
                        </div>
                      </div>
                    </article>
                  )}
                </div>
              </div>

              <footer className="flex justify-end border-t border-zinc-800 px-5 py-4 sm:px-7">
                <button
                  type="button"
                  onClick={() => setActionTender(null)}
                  className="rounded-xl border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
                >
                  Close panel
                </button>
              </footer>
            </section>
          </div>
        );
      })()}

      <ReadOnlyModal
        tender={selectedViewTender}
        deal={getDeal(selectedViewTender)}
        onClose={() => setViewTender(null)}
        onView={handleViewTenderDoc}
        onDownload={handleDownloadTenderDoc}
      />

      <EditModal
        tender={selectedEditTender}
        busyKey={busyKey}
        onClose={() => setEditTender(null)}
        onSave={handleSaveEdit}
        onAddFile={handleAddTenderFile}
        onDeleteFile={handleDeleteTenderFile}
        onDownload={handleDownloadTenderDoc}
      />

      <NegotiationModal
        tender={negotiationTender}
        projects={projects}
        negotiation={getNegotiationById(negotiationTender, testState)}
        onClose={() => setNegotiationTender(null)}
        onSave={handleSaveNegotiation}
      />

      {/* Existing PO / approval drawer uses the real backend route (markPoIssued). */}
      <TenderDrawer
        tender={activeTender}
        selectedFiles={poFileSelections[activeTender?._id] || []}
        busyKey={busyKey}
        onClose={() => setActiveTenderId(null)}
        onPoFileChange={handlePoFileChange}
        onSendToCEO={handleSendToCEO}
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

function getNegotiationById(tender, state) {
  if (!tender) return null;
  return state.negotiations?.[tender._id] || null;
}
