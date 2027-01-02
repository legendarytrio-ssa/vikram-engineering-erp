import {
  Check,
  ArrowUpRight,
  ClipboardList,
  Download,
  Eye,
  FileCheck2,
  FilePlus2,
  FileText,
  FolderKanban,
  FolderOpen,
  Loader2,
  MessageSquare,
  Plus,
  Pencil,
  Search,
  Send,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";

import DataTable from "./DataTable";
import NamedMultiUpload from "./NamedMultiUpload";
import { STATUS_DOTS, STATUS_STYLES, statusLabel } from "./salesStatus";

export function StatusPill({ status }) {
  const key = status || "PENDING";

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] ${
        STATUS_STYLES[key] || STATUS_STYLES.PENDING
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${STATUS_DOTS[key] || STATUS_DOTS.PENDING}`}
      />
      {statusLabel(key)}
    </span>
  );
}

export function SearchField({ value, onChange, placeholder }) {
  return (
    <div className="relative w-full sm:max-w-[320px]">
      <Search
        size={15}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
      />
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-zinc-800 bg-zinc-950/70 py-2.5 pl-9 pr-9 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-500/50 focus:ring-4 focus:ring-emerald-500/10"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}

export function SectionHeading({ eyebrow, accent = "text-zinc-500", title, meta }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className={`text-[11px] font-semibold uppercase tracking-[0.2em] ${accent}`}>
          {eyebrow}
        </p>
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-zinc-100">
          {title}
        </h2>
      </div>
      {meta}
    </div>
  );
}

export function LoadingChip({ label }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
      <Loader2 size={12} className="animate-spin" />
      {label}
    </span>
  );
}

export function EmptyState({ icon, tone, title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 px-5 py-12 text-center">
      <span className={`mx-auto grid h-12 w-12 place-items-center rounded-2xl ${tone}`}>
        {icon}
      </span>
      <h3 className="mt-4 text-sm font-semibold text-zinc-200">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-zinc-400">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

const docsCount = (tender) => tender.tenderDocs?.length || 0;

export function TenderTable({ tenders, loading = false, pending = false, onOpen, onLostBid }) {
  const columns = [
    {
      key: "title",
      label: "Tender",
      render: (tender) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-zinc-100">
            {tender.title || "Untitled tender"}
          </p>
          <p className="mt-0.5 truncate text-xs text-zinc-500">
            {tender.client?.name || "Unknown client"}
          </p>
          {tender.clientEnquiryNo && (
            <p className="mt-0.5 truncate font-mono text-[11px] text-zinc-500">
              Enquiry: {tender.clientEnquiryNo}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "code",
      label: "Code",
      render: (tender) => (
        <span className="font-mono text-xs text-zinc-400">{tender.code}</span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (tender) =>
        pending ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] text-amber-400">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            CEO APPROVED
          </span>
        ) : (
          <StatusPill status={tender.status} />
        ),
    },
    {
      key: "docs",
      label: "Docs",
      align: "center",
      render: (tender) => (
        <span className="inline-flex items-center gap-1 text-xs tabular-nums text-zinc-400">
          {docsCount(tender)}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (tender) => (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {(pending || tender.status === "APPLIED") && onLostBid && (
            <button
              type="button"
              onClick={() => onLostBid(tender)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/10 hover:text-rose-200"
            >
              <XCircle size={12} />
              Lost bid
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpen(tender._id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
          >
            {tender.status === "APPLIED" ? "Upload PO" : "View"}
            <ArrowUpRight size={12} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={tenders}
      loading={loading}
      skeletonRows={3}
      caption={pending ? "Winning bids awaiting purchase orders" : "Tender directory"}
      empty={
        <span className="inline-flex items-center gap-2">
          <ClipboardList size={16} />
          No tender records found.
        </span>
      }
    />
  );
}

const NoDoc = () => <span className="text-xs text-zinc-500">No doc</span>;

function FileAction({ doc, onView, onDownload, label = "file" }) {
  if (!doc?.key) return <NoDoc />;
  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={() => onView(doc)}
        className="rounded-md p-1.5 text-zinc-500 transition-colors duration-150 hover:bg-sky-500/10 hover:text-sky-400"
        title={`View ${label}`}
      >
        <Eye size={14} />
      </button>
      <button
        type="button"
        onClick={() => onDownload(doc)}
        className="rounded-md p-1.5 text-zinc-500 transition-colors duration-150 hover:bg-emerald-500/10 hover:text-emerald-400"
        title={`Download ${label}`}
      >
        <Download size={14} />
      </button>
    </div>
  );
}

function ProjectShortDescription({ project, busy, onSave }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(project.shortDescription || "");

  useEffect(() => setValue(project.shortDescription || ""), [project.shortDescription]);

  if (editing) {
    return (
      <div className="flex min-w-0 items-start gap-2">
        <textarea
          rows={2}
          maxLength={300}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Add a short description"
          className="min-w-0 flex-1 resize-y rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs leading-5 text-zinc-100 outline-none focus:border-emerald-500"
          aria-label={`Short description for ${project.projectCode}`}
        />
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            const saved = await onSave?.(project._id, value);
            if (saved) setEditing(false);
          }}
          className="rounded-md p-1.5 text-emerald-400 hover:bg-emerald-500/10 disabled:opacity-50"
          title="Save short description"
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => { setValue(project.shortDescription || ""); setEditing(false); }}
          className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-800 disabled:opacity-50"
          title="Cancel edit"
        >
          <X size={14} />
        </button>
      </div>
    );
  }

  return (
    <div className="group flex min-w-0 items-start gap-2">
      <p className="min-w-0 flex-1 whitespace-normal break-words text-xs font-medium leading-5 text-zinc-100">
        {project.shortDescription || <span className="italic text-zinc-500">No short description</span>}
      </p>
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="shrink-0 rounded-md p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-emerald-300"
        title="Edit short description"
      >
        <Pencil size={13} />
      </button>
    </div>
  );
}


export function ProjectTable({
  projects,
  loading = false,
  type = "ONGOING",
  busyKey,
  onViewProjectDoc,
  onDownloadProjectDoc,
  onUploadPaymentDetails,
  onUpdateProjectShortDescription,
  onJoinChat,
  highlightKey = null,
  onHighlightEnd,
}) {
  const isDelivered = type === "DELIVERED";

  const columns = [
    {
      key: "sl",
      label: "Sl No.",
      width: "85px",
      render: (_project, index) => (
        <span className="text-sm tabular-nums text-zinc-400">
          {index + 1}
        </span>
      ),
    },
    {
      key: "projectCode",
      label: "Project Code",
      width: "165px",
      render: (project) => (
        <span className="font-mono text-sm font-medium text-zinc-200">
          {project.projectCode || "—"}
        </span>
      ),
    },
    {
      key: "description",
      label: "Short Description",
      width: "330px",
      render: (project) => {
        const tender = project.tender || {};
        const code = tender.code
          ? `Tender ${tender.code}`
          : project.client?.name || "—";

        return (
          <div className="min-w-[270px] max-w-[330px]">
            <ProjectShortDescription
              project={project}
              busy={busyKey === `description-${project._id}`}
              onSave={onUpdateProjectShortDescription}
            />

            <p className="mt-1.5 truncate text-sm text-zinc-400">
              {project.projectName || tender.title || "Untitled project"}
            </p>

            <p className="mt-1 truncate text-xs text-zinc-500">
              {code}
              {project.clientEnquiryNo ? ` · Enquiry ${project.clientEnquiryNo}` : ""}
            </p>
          </div>
        );
      },
    },
    {
      key: "chat",
      label: "Chat Room",
      width: "155px",
      align: "center",
      render: (project) => (
        <button
          type="button"
          onClick={() => onJoinChat?.(project)}
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-emerald-500/30 bg-emerald-500/[0.07] px-3.5 py-2 text-sm font-semibold text-emerald-300 transition-colors duration-150 hover:border-emerald-400/60 hover:bg-emerald-500/15 hover:text-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          title={`Open chat room for ${project.projectCode}`}
        >
          <MessageSquare size={15} />
          Open Chat
        </button>
      ),
    },
    {
      key: "overview",
      label: "Overview",
      width: "270px",
      render: (project) => (
        <span className="line-clamp-3 max-w-[280px] text-sm leading-6 text-zinc-300">
          {project.salesData?.poDescription || project.tender?.title || "—"}
        </span>
      ),
    },
    {
      key: "po",
      label: "Download PO",
      width: "150px",
      align: "center",
      render: (project) => {
        const po = (project.tender?.poDocs || [])[0];

        return (
          <FileAction
            doc={po}
            label="PO"
            onView={onViewProjectDoc}
            onDownload={onDownloadProjectDoc}
          />
        );
      },
    },
    {
      key: "quality",
      label: "Quality Docs",
      width: "160px",
      align: "center",
      render: (project) => {
        const doc = (project.operationsData?.qcDocuments || [])[0];

        return (
          <FileAction
            doc={doc}
            label="quality doc"
            onView={onViewProjectDoc}
            onDownload={onDownloadProjectDoc}
          />
        );
      },
    },
  ];

  if (!isDelivered) {
    columns.push({
      key: "reminder",
      label: "Delivery Reminder",
      width: "180px",
      align: "center",
      render: (project) =>
        project.deliveryReminder ? (
          <span className="inline-flex rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-amber-300">
            {project.deliveryReminder}
          </span>
        ) : (
          <span className="text-sm text-zinc-400">No reminder</span>
        ),
    });
  } else {
    columns.push(
      {
        key: "taxInvoice",
        label: "Download Tax Invoice",
        align: "center",
        render: () => <NoDoc />,
      },
      {
        key: "dispatchDocs",
        label: "Download Dispatch docs",
        align: "center",
        render: () => <NoDoc />,
      },
      {
        key: "paymentStatus",
        label: "Payment Status",
        width: "170px",
        align: "center",
        render: (project) => {
          const status = project.financeData?.paymentStatus || "PENDING";

          return (
            <span className="inline-flex rounded-full border border-zinc-700/70 bg-zinc-800/70 px-3 py-1.5 text-xs font-semibold text-zinc-200">
              {status === "PENDING" ? "Pending" : status}
            </span>
          );
        },
      },
      {
        key: "paymentDetails",
        label: "Payment Details",
        align: "left",
        width: "270px",
        render: (project) => {
          const docs = project.financeData?.paymentDetails || [];
          const key = `payment-${project._id}`;

          return (
            <div className="flex min-w-[230px] flex-col gap-2.5">
              {docs.length === 0 ? (
                <NoDoc />
              ) : (
                <div className="flex flex-col gap-1.5">
                  {docs.map((doc) => (
                    <div
                      key={doc.key}
                      className="flex items-center justify-between gap-2"
                    >
                      <span
                        className="max-w-[150px] truncate text-sm text-zinc-300"
                        title={doc.originalName}
                      >
                        {doc.originalName}
                      </span>

                      <FileAction
                        doc={doc}
                        label="payment details"
                        onView={onViewProjectDoc}
                        onDownload={onDownloadProjectDoc}
                      />
                    </div>
                  ))}
                </div>
              )}

              <NamedMultiUpload
                icon={busyKey === key ? Loader2 : FilePlus2}
                label={busyKey === key ? "Uploading…" : "Upload"}
                disabled={busyKey === key}
                onChange={(event) =>
                  onUploadPaymentDetails?.(project._id, event)
                }
                title="Name payment details"
                buttonClassName="inline-flex w-fit items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300 transition-colors duration-150 hover:border-emerald-500/40 hover:text-emerald-300"
              />
            </div>
          );
        },
      }
    );
  }

  return (
    <DataTable
      columns={columns}
      rows={projects}
      loading={loading}
      skeletonRows={4}
      minWidth={isDelivered ? "1850px" : "1400px"}
      caption={isDelivered ? "Delivered projects" : "Ongoing projects"}
      topScrollbar
      highlightKey={highlightKey}
      onHighlightEnd={onHighlightEnd}
      empty={
        <span className="inline-flex items-center gap-2">
          <FolderKanban size={17} />
          {isDelivered
            ? "No delivered projects yet."
            : "No ongoing projects yet."}
        </span>
      }
    />
  );
}


const fileTone = (name = "") => {
  const ext = name.split(".").pop()?.toLowerCase();

  if (ext === "pdf") return "bg-rose-500/10 text-rose-400";
  if (["xls", "xlsx", "csv"].includes(ext)) {
    return "bg-emerald-500/10 text-emerald-400";
  }
  if (["doc", "docx"].includes(ext)) return "bg-sky-500/10 text-sky-400";
  if (["png", "jpg", "jpeg", "webp", "svg"].includes(ext)) {
    return "bg-violet-500/10 text-violet-400";
  }
  return "bg-zinc-500/10 text-zinc-400";
};

export function DocumentTable({
  docs = [],
  uploading = false,
  caption = "Attached documents",
  empty = "No documents attached yet.",
  onView,
  onDownload,
  onDelete,
}) {
  const showActions = Boolean(onView || onDownload || onDelete);

  const columns = [
    {
      key: "originalName",
      label: "Document",
      render: (doc) => (
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${fileTone(
              doc.originalName,
            )}`}
          >
            <FileText size={14} />
          </span>
          <span className="min-w-0">
            <span
              className="block truncate text-xs font-medium text-zinc-200"
              title={doc.originalName}
            >
              {doc.originalName}
            </span>
            <span className="block text-[10px] uppercase tracking-[0.1em] text-zinc-500">
              {doc.originalName?.split(".").pop()?.toLowerCase() || "file"}
            </span>
          </span>
        </div>
      ),
    },
    ...(showActions
      ? [
          {
            key: "actions",
            label: "Actions",
            align: "right",
            render: (doc) => (
              <span className="inline-flex items-center gap-0.5">
                {onView && (
                  <button
                    type="button"
                    onClick={() => onView(doc)}
                    className="rounded-md p-1.5 text-zinc-500 transition-colors duration-150 hover:bg-sky-500/10 hover:text-sky-400"
                    title="View file in browser"
                  >
                    <Eye size={14} />
                  </button>
                )}
                {onDownload && (
                  <button
                    type="button"
                    onClick={() => onDownload(doc)}
                    className="rounded-md p-1.5 text-zinc-500 transition-colors duration-150 hover:bg-emerald-500/10 hover:text-emerald-400"
                    title="Download file"
                  >
                    <Download size={14} />
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(doc)}
                    className="rounded-md p-1.5 text-zinc-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                    title="Delete file"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </span>
            ),
          },
        ]
      : []),
  ];

  return (
    <DataTable
      columns={columns}
      rows={docs}
      loading={uploading}
      skeletonRows={2}
      dense
      minWidth="100%"
      caption={caption}
      empty={empty}
    />
  );
}

export function AttachmentPanel({
  title,
  docs = [],
  uploading = false,
  emptyHint,
  onChange,
  onDownload,
  onDelete,
}) {
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FolderOpen size={14} className="text-zinc-500" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
            {title}
          </span>
          <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] font-medium tabular-nums text-zinc-400">
            {docs.length}
          </span>
        </div>

        <NamedMultiUpload
          icon={uploading ? Loader2 : Plus}
          label={uploading ? "Uploading…" : "Add files"}
          disabled={uploading}
          onChange={onChange}
          title={title ? `Name ${title.toLowerCase()}` : "Name attachments"}
          buttonClassName={`inline-flex items-center gap-1.5 rounded-lg border border-dashed px-3 py-1.5 text-xs font-semibold transition ${
            uploading
              ? "border-zinc-800 text-zinc-500"
              : "border-emerald-500/30 bg-emerald-500/5 text-emerald-400 hover:border-emerald-400/60 hover:bg-emerald-500/10"
          }`}
        />
      </div>

      {docs.length === 0 ? (
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-zinc-800 bg-zinc-900/40 px-4 py-4">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-zinc-900 text-zinc-600">
            <FilePlus2 size={16} />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-zinc-300">No documents attached yet</p>
            <p className="mt-0.5 text-[11px] leading-5 text-zinc-500">{emptyHint}</p>
          </div>
        </div>
      ) : (
        <DocumentTable
          docs={docs}
          uploading={uploading}
          onDownload={onDownload}
          onDelete={onDelete}
        />
      )}
    </div>
  );
}

export function PoPanel({
  selectedFiles = [],
  sending = false,
  rejecting = false,
  onPick,
  onSend,
}) {
  const isBusy = sending || rejecting;

  return (
    <div className="rounded-xl border border-amber-900/40 bg-amber-500/[0.04] p-4">
      <div className="flex items-center gap-2">
        <FileCheck2 size={15} className="text-amber-400" />
        <h3 className="text-sm font-medium text-zinc-100">Upload winning purchase order</h3>
      </div>
      <p className="mt-1 text-xs leading-5 text-zinc-500">
        Attach the signed PO and send the package to the CEO for approval.
      </p>

      <NamedMultiUpload
        disabled={isBusy}
        onChange={onPick}
        title="Name purchase order documents"
        renderTrigger={({ onClick }) => (
          <button
            type="button"
            onClick={onClick}
            disabled={isBusy}
            className={`mt-3 flex w-full items-center gap-3 rounded-lg border border-dashed px-3 py-3 text-left transition ${
              isBusy
                ? "cursor-not-allowed border-zinc-800 bg-zinc-900/40 opacity-60"
                : "border-zinc-700 bg-zinc-900/60 hover:border-amber-500/50 hover:bg-amber-500/[0.04]"
            }`}
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-zinc-800 text-zinc-400">
              <FilePlus2 size={16} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-zinc-200">
                {selectedFiles.length > 0
                  ? `${selectedFiles.length} document(s) ready`
                  : "Browse PO documents"}
              </span>
              <span className="block truncate text-[11px] text-zinc-500">
                {selectedFiles.length > 0
                  ? selectedFiles.map((file) => file.name).join(", ")
                  : "PDF, DOCX, scans — multiple files supported"}
              </span>
            </span>
          </button>
        )}
      />

      <button
        type="button"
        onClick={onSend}
        disabled={isBusy || selectedFiles.length === 0}
        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-amber-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {sending ? (
          <>
            <Loader2 size={15} className="animate-spin" />
            Sending…
          </>
        ) : (
          <>
            Send to CEO
            <Send size={15} />
          </>
        )}
      </button>
    </div>
  );
}

export function Drawer({ open, eyebrow, title, onClose, children }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="overlay-in absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="drawer-in relative flex h-full w-full flex-col border-l border-zinc-800 bg-zinc-900 shadow-2xl sm:max-w-md"
      >
        <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-5 py-4">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
              {eyebrow}
            </p>
            <h2 className="mt-1 truncate text-base font-semibold text-zinc-100">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-2 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
          >
            <X size={15} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
      </aside>
    </div>
  );
}

export function MetaTile({ label, children }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3">
      <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">{label}</p>
      <p className="mt-1 truncate text-xs font-medium text-zinc-200">{children}</p>
    </div>
  );
}

export function TenderDrawer({
  tender,
  selectedFiles = [],
  busyKey,
  onClose,
  onPoFileChange,
  onSendToCEO,
  onAddTenderFile,
  onDownloadFile,
  onDeleteTenderFile,
}) {
  if (!tender) return null;

  return (
    <Drawer
      open
      eyebrow="Tender record"
      title={tender.title || "Untitled tender"}
      onClose={onClose}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill status={tender.status} />
          <span className="rounded-full border border-zinc-800 bg-zinc-950/60 px-2.5 py-1 font-mono text-[11px] text-zinc-400">
            {tender.code}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <MetaTile label="Client">{tender.client?.name || "Unknown client"}</MetaTile>
          <MetaTile label="Client Enquiry No">{tender.clientEnquiryNo || "—"}</MetaTile>
          <MetaTile label="Documents">
            {(tender.tenderDocs || []).length} attached
          </MetaTile>
        </div>

        {tender.status === "APPLIED" && (
          <PoPanel
            selectedFiles={selectedFiles}
            sending={busyKey === `po-${tender._id}`}
            rejecting={busyKey === `reject-${tender._id}`}
            onPick={(event) => onPoFileChange(event, tender._id)}
            onSend={() => onSendToCEO(tender._id)}
          />
        )}

        <AttachmentPanel
          title="Tender attachments"
          docs={tender.tenderDocs || []}
          uploading={busyKey === `tender-files-${tender._id}`}
          emptyHint="Add the tender brief, BOQ, or bid documents to keep this record complete."
          onChange={(event) => onAddTenderFile(event, tender._id)}
          onDownload={(doc) => onDownloadFile("tenders", doc.key, doc.originalName)}
          onDelete={(doc) => onDeleteTenderFile(tender._id, doc.key)}
        />
      </div>
    </Drawer>
  );
}
