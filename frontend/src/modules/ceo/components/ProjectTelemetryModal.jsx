import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  CloudUpload,
  Download,
  Eye,
  FileText,
  Info,
  X,
} from "lucide-react";

import NamedMultiUpload from "../../sales/components/NamedMultiUpload";

const FILTERS = [
  { key: "all", label: "All Slots" },
  { key: "uploaded", label: "Uploaded" },
  { key: "pending", label: "Missing" },
];

const docName = (doc) => doc?.originalName || doc?.name || "Untitled document";

const formatFileSize = (doc) => {
  const bytes = doc?.size ?? doc?.fileSize;
  if (!Number.isFinite(bytes)) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const filterButtonClass = (active) =>
  `rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors duration-150 ${
    active
      ? "bg-[#4EDEA3] text-[#003824]"
      : "border border-[#3C4A42] bg-[#262A33] text-[#BBCABF] hover:text-[#DFE2EE]"
  }`;

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded bg-[#1C2028] text-[#7BD0FF] transition-colors hover:bg-[#31353E]";

export default function ProjectTelemetryModal({
  project,
  tender,
  isUploading,
  onClose,
  onUpload,
  onViewFile,
  onDownloadFile,
}) {
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState({});
  const [activeSlot, setActiveSlot] = useState(null);
  const [toast, setToast] = useState("");
  const uploadRef = useRef(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  const isOpen = Boolean(project);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeRef.current();
    };
    const previousOverflow = document.body.style.overflow;
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const slots = useMemo(() => {
    const list = [
      {
        id: "sales-bidding",
        group: "tender",
        number: "01",
        title: "Sales Bidding Docs",
        docs: tender?.tenderDocs,
        emptyHint: "Awaiting sales bidding package",
      },
      {
        id: "winning-po",
        group: "tender",
        number: "03",
        title: "Winning Purchase Orders",
        docs: tender?.poDocs,
        emptyHint: "Awaiting winning purchase orders",
      },
      {
        id: "client-handover",
        group: "ops",
        number: "04",
        title: "Sales Data: Client Handover",
        docs: project?.salesData?.documents,
        vault: "salesData.documents",
        emptyHint: "Awaiting client handover package",
      },
      {
        id: "qc-docs",
        group: "ops",
        number: "05",
        title: "Operations: QC Docs",
        docs: project?.operationsData?.qcDocuments,
        vault: "operationsData.qcDocuments",
        emptyHint: "Awaiting quality inspection reports",
      },
      {
        id: "purchase-docs",
        group: "ops",
        number: "06",
        title: "Operations: Purchase Docs",
        docs: project?.operationsData?.purchaseDocuments,
        vault: "operationsData.purchaseDocuments",
        emptyHint: "Awaiting vendor purchase slips",
      },
      {
        id: "finance-tax",
        group: "ops",
        number: "07",
        title: "Finance: Invoices & Tax",
        docs: project?.financeData?.documents,
        vault: "financeData.documents",
        emptyHint: "Awaiting GST invoices & tax receipts",
      },
    ];

    return list.map((slot) => ({
      ...slot,
      docs: Array.isArray(slot.docs) ? slot.docs : [],
    }));
  }, [project, tender]);

  const uploadedCount = slots.filter((slot) => slot.docs.length > 0).length;
  const tenderUploaded = slots.filter(
    (slot) => slot.group === "tender" && slot.docs.length > 0,
  ).length;
  const opsUploaded = slots.filter(
    (slot) => slot.group === "ops" && slot.docs.length > 0,
  ).length;
  const progress = Math.round((uploadedCount / slots.length) * 100);

  const visibleSlots = slots.filter((slot) => {
    if (filter === "uploaded") return slot.docs.length > 0;
    if (filter === "pending") return slot.docs.length === 0;
    return true;
  });

  const isExpanded = (id) => expanded[id] !== false;

  const toggleSlot = (id) =>
    setExpanded((previous) => ({ ...previous, [id]: !isExpanded(id) }));

  const requestUpload = (slot) => {
    if (!slot.vault || isUploading) return;
    setActiveSlot(slot.id);
    uploadRef.current?.open();
  };

  const handleFileChange = (event) => {
    const slot = slots.find((item) => item.id === activeSlot);
    const count = event.target.files?.length || 0;
    if (!slot?.vault || !count) return;

    setToast(
      `Attaching ${count} file${count > 1 ? "s" : ""} to ${slot.title}…`,
    );
    onUpload(event, project._id, slot.vault);
    setActiveSlot(null);
  };

  const renderFileCard = (doc) => {
    const name = docName(doc);
    const extension = (doc.originalName || "file").split(".").pop().toUpperCase();
    const size = formatFileSize(doc);
    const meta = [extension, size, "Verified"].filter(Boolean).join(" · ");

    return (
      <article
        key={doc._id || doc.key || name}
        className="flex items-center justify-between gap-4 rounded bg-[#262A33] p-4"
        style={{ border: "1px solid #3C4A42" }}
      >
        <header className="flex min-w-0 items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded bg-[#1C2028] text-[#4EDEA3]">
            <FileText size={19} />
          </span>
          <span className="min-w-0">
            <h3 className="break-all text-[13px] font-semibold text-[#DFE2EE]" title={name}>
              {name}
            </h3>
            <p className="font-mono text-[11px] tabular-nums text-[#BBCABF]">{meta}</p>
          </span>
        </header>
        <footer className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label={`Preview ${name}`}
            title={`Preview ${name}`}
            className={iconButtonClass}
            onClick={() => {
              setToast(`Opening document preview for ${name}`);
              onViewFile(doc.key, name);
            }}
          >
            <Eye size={16} />
          </button>
          <button
            type="button"
            aria-label={`Download ${name}`}
            title={`Download ${name}`}
            className={`${iconButtonClass} !text-[#4EDEA3]`}
            onClick={() => {
              setToast(`Preparing download: ${name}`);
              onDownloadFile(doc.key, name);
            }}
          >
            <Download size={16} />
          </button>
        </footer>
      </article>
    );
  };

  const renderSlot = (slot) => {
    const hasDocs = slot.docs.length > 0;
    const isTender = slot.group === "tender";
    const statusLabel = hasDocs
      ? `${slot.docs.length} File${slot.docs.length > 1 ? "s" : ""}`
      : "Empty";

    return (
      <div
        key={slot.id}
        className="overflow-hidden rounded bg-[#181C24]"
        style={{ border: "1px solid #3C4A42" }}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            aria-expanded={isExpanded(slot.id)}
            onClick={() => toggleSlot(slot.id)}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
          >
            <span
              className={`font-mono text-[12px] tabular-nums ${
                hasDocs ? (isTender ? "text-[#4EDEA3]" : "text-[#7BD0FF]") : "text-[#BBCABF]"
              }`}
            >
              {slot.number}
            </span>
            {!isTender && (
              <ChevronDown
                size={16}
                className={`shrink-0 text-[#BBCABF] transition-transform duration-200 ${
                  isExpanded(slot.id) ? "" : "-rotate-90"
                }`}
              />
            )}
            <span className="truncate text-[13px] font-semibold uppercase tracking-wide text-[#DFE2EE]">
              {slot.title}
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-2">
            <span
              className={`rounded px-2 py-1 font-mono text-[11px] ${
                hasDocs
                  ? "bg-[#10B981] text-[#00422B]"
                  : "bg-[#31353E] text-[#BBCABF]"
              }`}
            >
              {statusLabel}
            </span>
            {isTender && (
              <ChevronDown
                size={16}
                className={`text-[#BBCABF] transition-transform duration-200 ${
                  isExpanded(slot.id) ? "" : "-rotate-90"
                }`}
              />
            )}
          </div>
        </div>

        {isExpanded(slot.id) && (
          <div className="space-y-2 px-4 pb-4 pt-1">
            {hasDocs ? (
              <>
                {slot.docs.map(renderFileCard)}
                {slot.vault && (
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => requestUpload(slot)}
                    className="flex w-full items-center justify-center gap-2 rounded border border-dashed px-4 py-2.5 text-[12px] font-semibold transition-colors hover:bg-[#262A33] disabled:cursor-wait disabled:opacity-60"
                    style={{ borderColor: "#3C4A42", color: "#7BD0FF" }}
                  >
                    <CloudUpload size={15} /> Add more named files
                  </button>
                )}
              </>
            ) : slot.vault ? (
              <button
                type="button"
                disabled={isUploading}
                onClick={() => requestUpload(slot)}
                className="flex w-full items-center justify-between gap-4 rounded border border-dashed px-4 py-3 text-left transition-colors hover:bg-[#262A33] disabled:cursor-wait disabled:opacity-60"
                style={{ borderColor: "#3C4A42", backgroundColor: "#1C2028" }}
              >
                <span className="flex items-center gap-3">
                  <CloudUpload size={19} className="text-[#BBCABF]" />
                  <span>
                    <span className="block text-[13px] text-[#DFE2EE]">
                      {isUploading && activeSlot === slot.id
                        ? "Uploading…"
                        : slot.emptyHint}
                    </span>
                    <span className="block font-mono text-[11px] text-[#BBCABF]">
                      PDF, DOCX · Max 25 MB
                    </span>
                  </span>
                </span>
                <span className="shrink-0 text-[13px] font-semibold text-[#7BD0FF]">
                  Add File
                </span>
              </button>
            ) : (
              <div
                className="flex items-center gap-3 rounded border border-dashed px-4 py-3"
                style={{ borderColor: "#3C4A42", backgroundColor: "#1C2028" }}
              >
                <FileText size={18} className="shrink-0 text-[#BBCABF]" />
                <span>
                  <span className="block text-[13px] text-[#BBCABF]">{slot.emptyHint}</span>
                  <span className="block font-mono text-[11px] text-[#86948A]">
                    Managed by Sales
                  </span>
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  if (!project) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0A0E16]/90 p-4 backdrop-blur-sm sm:p-6">
      <button
        type="button"
        aria-label="Close project telemetry"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      <main
        role="dialog"
        aria-modal="true"
        aria-labelledby="telemetry-project-title"
        className="relative z-10 flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg"
        style={{ border: "1px solid #3C4A42", backgroundColor: "#181C24" }}
      >
        <header
          className="flex flex-col gap-4 px-6 py-5 sm:px-8"
          style={{ backgroundColor: "#1C2028", borderBottom: "1px solid #3C4A42" }}
        >
          <div className="flex items-start justify-between gap-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[12px] font-bold uppercase tracking-wider text-[#F59E0B]">
                  Project Telemetry
                </span>
                <span className="text-[#86948A]">/</span>
                <span
                  className="rounded px-2 py-1 font-mono text-[12px] font-bold text-[#FCD34D]"
                  style={{ backgroundColor: "#3B2806", border: "1px solid #F59E0B" }}
                >
                  {project.projectCode}
                </span>
              </div>
              <h1
                id="telemetry-project-title"
                className="mt-2 break-words text-[28px] font-bold leading-tight tracking-tight text-[#DFE2EE] lg:text-[36px]"
              >
                {project.projectName}
              </h1>
            </div>

            <div className="flex shrink-0 items-center gap-4">
              <div
                className="hidden flex-col items-end gap-2 rounded px-4 py-2 sm:flex"
                style={{ backgroundColor: "#262A33", border: "1px solid #3C4A42" }}
              >
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#BBCABF]">
                    Vault Readiness
                  </span>
                  <span className="font-mono text-[12px] font-bold tabular-nums text-[#4EDEA3]">
                    {uploadedCount} / {slots.length} Docs
                  </span>
                </div>
                <div className="h-1.5 w-36 overflow-hidden rounded-full bg-[#0A0E16]">
                  <div
                    className="h-full rounded-full bg-[#4EDEA3] transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                aria-label="Close project telemetry"
                onClick={onClose}
                className="inline-flex h-10 w-10 items-center justify-center rounded text-[#BBCABF] transition-colors hover:bg-[#31353E] hover:text-[#DFE2EE]"
                style={{ backgroundColor: "#262A33", border: "1px solid #3C4A42" }}
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter document slots">
              {FILTERS.map((item) => {
                const active = filter === item.key;
                const label =
                  item.key === "uploaded"
                    ? `Uploaded (${uploadedCount})`
                    : item.key === "pending"
                      ? `Missing (${slots.length - uploadedCount})`
                      : `All Slots (${slots.length})`;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(item.key)}
                    className={filterButtonClass(active)}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <p className="text-[13px] text-[#BBCABF]">
              Click any slot to attach a file or inspect uploaded records.
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 items-start gap-4 overflow-y-auto p-6 sm:p-8 lg:grid-cols-2">
          <section
            aria-labelledby="telemetry-tender-heading"
            className="flex flex-col gap-4 rounded-lg p-5"
            style={{ backgroundColor: "#1C2028", border: "1px solid #3C4A42" }}
          >
            <header
              className="flex items-center justify-between gap-3 pb-4"
              style={{ borderBottom: "1px solid #3C4A42" }}
            >
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#4EDEA3]" />
                <h2 id="telemetry-tender-heading" className="text-[20px] font-semibold text-[#4EDEA3]">
                  Originating Tender
                </h2>
              </div>
              <span
                className="rounded px-2 py-1 font-mono text-[12px] tabular-nums text-[#DFE2EE]"
                style={{ backgroundColor: "#31353E" }}
              >
                {tenderUploaded} / 3
              </span>
            </header>
            <div className="flex flex-col gap-4">
              {slots.filter((slot) => slot.group === "tender" && visibleSlots.includes(slot)).map(renderSlot)}
            </div>
          </section>

          <section
            aria-labelledby="telemetry-ops-heading"
            className="flex flex-col gap-4 rounded-lg p-5"
            style={{ backgroundColor: "#1C2028", border: "1px solid #3C4A42" }}
          >
            <header
              className="flex items-center justify-between gap-3 pb-4"
              style={{ borderBottom: "1px solid #3C4A42" }}
            >
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#7BD0FF]" />
                <h2 id="telemetry-ops-heading" className="text-[20px] font-semibold text-[#7BD0FF]">
                  Active Operations &amp; Finance
                </h2>
              </div>
              <span
                className="rounded px-2 py-1 font-mono text-[12px] tabular-nums text-[#DFE2EE]"
                style={{ backgroundColor: "#31353E" }}
              >
                {opsUploaded} / 4
              </span>
            </header>
            <div className="flex flex-col gap-4">
              {slots.filter((slot) => slot.group === "ops" && visibleSlots.includes(slot)).map(renderSlot)}
            </div>
          </section>
        </div>

        {toast && (
          <footer
            className="flex items-center justify-between gap-4 px-6 py-3 sm:px-8"
            style={{ backgroundColor: "#1C2028", borderTop: "1px solid #3C4A42" }}
          >
            <div className="flex items-center gap-2">
              <Info size={18} className="text-[#7BD0FF]" />
              <p className="text-[13px] text-[#DFE2EE]">{toast}</p>
            </div>
            <button
              type="button"
              onClick={() => setToast("")}
              className="text-[13px] font-semibold text-[#BBCABF] hover:text-[#DFE2EE]"
            >
              Dismiss
            </button>
          </footer>
        )}
      </main>

      <NamedMultiUpload
        ref={uploadRef}
        disabled={isUploading}
        onChange={handleFileChange}
        renderTrigger={() => null}
        title={`Name documents for ${
          slots.find((item) => item.id === activeSlot)?.title || "this slot"
        }`}
      />
    </div>
  );
}
