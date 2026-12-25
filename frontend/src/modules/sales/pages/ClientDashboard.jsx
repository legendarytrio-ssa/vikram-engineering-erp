import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  ArrowLeft,
  Building2,
  Check,
  CirclePlus,
  FileDown,
  FileSpreadsheet,
  IndianRupee,
  Pencil,
  Phone,
  UserCheck,
} from "lucide-react";
import salesApi from "../services/salesApi";
import WorkspaceNav from "../components/WorkspaceNav";

const TYPE_STYLES = {
  GOVT: "bg-sky-500/10 text-sky-400 border-sky-500/20",
  PVT: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  MAIN_CONTRACTOR: "bg-amber-500/10 text-amber-400 border-amber-500/20",
};

const formatINR = (val) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(val) || 0);

const formatPdfAmount = (val) =>
  new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(val) || 0);

// Format server-generated timestamps using Indian Standard Time.
const formatIndianDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(parsedDate);
};

export default function ClientDashboard() {
  const { clientId, id } = useParams();
  const activeId = clientId || id;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // Inline Order Booked edit
  const [editingOrder, setEditingOrder] = useState(false);
  const [orderInput, setOrderInput] = useState("");

  // Add Ledger Entry form state. Date is generated automatically on the server.
  const [showEntryForm, setShowEntryForm] = useState(false);
  const [billOrChequeNo, setBillOrChequeNo] = useState("");
  const [debit, setDebit] = useState("");
  const [credit, setCredit] = useState("");
  const [noteCategory, setNoteCategory] = useState("NONE");
  const [submitting, setSubmitting] = useState(false);

  const fetchDashboard = async () => {
    if (!activeId) {
      setErrorMsg("No client ID found in the URL.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setErrorMsg("");
      const res = await salesApi.get(`/clients/${activeId}/dashboard`);
      setData(res.data);
      setOrderInput(String(res.data?.summary?.totalOrderBooked ?? 0));
    } catch (err) {
      console.error("Failed to fetch client dashboard:", err);
      setErrorMsg(
        err.response?.data?.error ||
        `Request failed (${err.response?.status || "Network Error"})`
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial API hydration is required before the dashboard can render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  const handleSaveOrderBooked = async () => {
    try {
      await salesApi.patch(`/clients/${activeId}/ledger/order-booked`, {
        totalOrderBooked: Number(orderInput) || 0,
      });
      setEditingOrder(false);
      await fetchDashboard();
    } catch (err) {
      console.error("Failed to update order booked:", err);
    }
  };

  const handleAddEntry = async (e) => {
    e.preventDefault();
    if (!billOrChequeNo.trim()) return;

    setSubmitting(true);
    try {
      await salesApi.post(`/clients/${activeId}/ledger/entries`, {
        billOrChequeNo: billOrChequeNo.trim(),
        debit: Number(debit) || 0,
        credit: Number(credit) || 0,
        // Keep the category for the existing debit/credit-note accounting logic.
        // No note text or custom fields are collected or displayed.
        notes: {
          category: noteCategory,
          text: "",
        },
      });

      setBillOrChequeNo("");
      setDebit("");
      setCredit("");
      setNoteCategory("NONE");
      setShowEntryForm(false);
      await fetchDashboard();
    } catch (err) {
      console.error("Failed to add ledger entry:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadPDF = () => {
    if (!data?.client) return;

    const { client, summary, masterLedger } = data;
    const entries = masterLedger?.entries || [];
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header accent and company heading
    doc.setFillColor(16, 185, 129);
    doc.rect(14, 12, pageWidth - 28, 1.5, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(15, 23, 42);
    doc.text("Bikram-Engineering", 14, 22);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Statement Date: ${new Date().toLocaleDateString("en-IN")}`,
      pageWidth - 14,
      22,
      { align: "right" }
    );

    // Client details
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(30, 41, 59);
    doc.text(`Client: ${client.name}`, 14, 30);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    const subParts = [`Contact: ${client.contactNo || "N/A"}`];
    if (client.type) subParts.push(`Category: ${client.type.replace("_", " ")}`);
    if (client.organisationCEO) subParts.push(`CEO / Head: ${client.organisationCEO}`);
    doc.text(subParts.join("   |   "), 14, 36);

    // Financial summary: use a two-row layout so long amounts never
    // overflow the background strip or push the Payment Due value off-page.
    const summaryBoxX = 14;
    const summaryBoxY = 40;
    const summaryBoxWidth = pageWidth - 28;
    const summaryBoxHeight = 20;
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(
      summaryBoxX,
      summaryBoxY,
      summaryBoxWidth,
      summaryBoxHeight,
      2,
      2,
      "FD"
    );

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);

    const summaryLeftX = summaryBoxX + 4;
    const summaryRightX = summaryBoxX + summaryBoxWidth / 2 + 2;
    const summaryFirstRowY = summaryBoxY + 7;
    const summarySecondRowY = summaryBoxY + 15;

    doc.text(
      `Order Booked: Rs. ${formatPdfAmount(summary.totalOrderBooked)}`,
      summaryLeftX,
      summaryFirstRowY,
      { maxWidth: summaryBoxWidth / 2 - 8 }
    );
    doc.text(
      `Delivered: Rs. ${formatPdfAmount(summary.totalValueDelivered)}`,
      summaryRightX,
      summaryFirstRowY,
      { maxWidth: summaryBoxWidth / 2 - 8 }
    );
    doc.text(
      `Received: Rs. ${formatPdfAmount(summary.totalPaymentReceived)}`,
      summaryLeftX,
      summarySecondRowY,
      { maxWidth: summaryBoxWidth / 2 - 8 }
    );
    doc.text(
      `Payment Due: Rs. ${formatPdfAmount(summary.totalPaymentDue)}`,
      summaryRightX,
      summarySecondRowY,
      { maxWidth: summaryBoxWidth / 2 - 8 }
    );

    // Ledger contains only the five requested columns. Date and note type are not printed.
    const tableHead = [[
      "Sl No",
      "Date",
      "Bill / Cheque No",
      "Debit (Rs.)",
      "Credit (Rs.)",
      "Balance (Rs.)",
    ]];

    const tableBody = entries.map((row) => [
      row.slNo,
      formatIndianDate(row.date),
      row.billOrChequeNo,
      row.debit > 0 ? formatPdfAmount(row.debit) : "—",
      row.credit > 0 ? formatPdfAmount(row.credit) : "—",
      formatPdfAmount(row.balance),
    ]);

    const tableFoot = [[
      "",
      "",
      "TOTAL",
      formatPdfAmount(summary.totalValueDelivered),
      formatPdfAmount(summary.totalPaymentReceived),
      formatPdfAmount(summary.totalPaymentDue),
    ]];

    autoTable(doc, {
      startY: 65,
      head: tableHead,
      body:
        tableBody.length > 0
          ? tableBody
          : [["—", "—", "No ledger entries recorded", "—", "—", "—"]],
      foot: tableBody.length > 0 ? tableFoot : undefined,
      theme: "grid",
      styles: {
        font: "helvetica",
        fontSize: 8.5,
        cellPadding: 2.5,
        textColor: [30, 41, 59],
        lineColor: [203, 213, 225],
        lineWidth: 0.2,
        overflow: "linebreak",
        valign: "middle",
      },
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        valign: "middle",
      },
      footStyles: {
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
        fontStyle: "bold",
      },
      columnStyles: {
        0: { halign: "center", cellWidth: 12 },
        1: { halign: "center", cellWidth: 23 },
        2: { cellWidth: 45 },
        3: { halign: "right", cellWidth: 30 },
        4: { halign: "right", cellWidth: 30 },
        5: { halign: "right", cellWidth: 36, fontStyle: "bold" },
      },
      didDrawPage: (hookData) => {
        const pageCount = doc.internal.getNumberOfPages();
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text(
          `Bikram-Engineering · ${client.name} Master Ledger`,
          14,
          doc.internal.pageSize.getHeight() - 8
        );
        doc.text(
          `Page ${hookData.pageNumber} of ${pageCount}`,
          pageWidth - 14,
          doc.internal.pageSize.getHeight() - 8,
          { align: "right" }
        );
      },
    });

    const safeFileName = client.name.replace(/[^a-zA-Z0-9]/g, "_");
    doc.save(`Bikram-Engineering_${safeFileName}_Ledger.pdf`);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
        Loading client dashboard...
      </div>
    );
  }

  if (!data?.client) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-950 text-zinc-300">
        <p>{errorMsg || "Client record not found."}</p>
        <Link to="/sales/clients" className="text-sky-400 hover:underline">
          Return to Client Directory
        </Link>
      </div>
    );
  }

  const { client, summary, masterLedger } = data;
  const entries = masterLedger?.entries || [];

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <WorkspaceNav eyebrow="CLIENT LEDGER" />

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <Link
          to="/sales/clients"
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-zinc-200"
        >
          <ArrowLeft size={16} /> Back to Client Directory
        </Link>

        {/* Client Header */}
        <section className="mt-6 flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {client.name}
              </h1>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${TYPE_STYLES[client.type] || "border-zinc-700 bg-zinc-800 text-zinc-300"
                  }`}
              >
                {client.type === "MAIN_CONTRACTOR"
                  ? "MAIN CONTRACTOR (SUB-CONTRACT)"
                  : client.type}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-5 text-sm text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <Phone size={14} className="text-emerald-400" /> {client.contactNo}
              </span>
              {client.organisationCEO && (
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck size={14} className="text-emerald-400" /> {client.organisationCEO}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Building2 size={14} className="text-emerald-400" />
                {data.projects?.length || 0} Projects · {data.tenders?.length || 0} Tenders
              </span>
            </div>
          </div>
        </section>

        {/* Financial KPI Cards */}
        <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <span>Total Order Booked</span>
              <button
                type="button"
                onClick={() => setEditingOrder((v) => !v)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                title="Edit Total Order Booked"
              >
                <Pencil size={14} />
              </button>
            </div>

            {editingOrder ? (
              <div className="mt-3 flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  value={orderInput}
                  onChange={(e) => setOrderInput(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-sm text-white outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={handleSaveOrderBooked}
                  className="rounded-lg bg-emerald-600 p-2 text-white hover:bg-emerald-500"
                >
                  <Check size={14} />
                </button>
              </div>
            ) : (
              <p className="mt-3 text-2xl font-bold text-white">
                {formatINR(summary.totalOrderBooked)}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Total Value Delivered
            </p>
            <p className="mt-3 text-2xl font-bold text-sky-400">
              {formatINR(summary.totalValueDelivered)}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {summary.totalCreditNotes > 0 || summary.totalDebitNotes > 0
                ? `Net of DN (${formatINR(summary.totalDebitNotes)}) / CN (${formatINR(
                  summary.totalCreditNotes
                )})`
                : "Net Billed Value"}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Total Payment Received
            </p>
            <p className="mt-3 text-2xl font-bold text-emerald-400">
              {formatINR(summary.totalPaymentReceived)}
            </p>
            <p className="mt-1 text-xs text-zinc-500">Receipts Credited</p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Total Payment Due
            </p>
            <p
              className={`mt-3 text-2xl font-bold ${summary.totalPaymentDue > 0 ? "text-amber-400" : "text-emerald-400"
                }`}
            >
              {formatINR(summary.totalPaymentDue)}
            </p>
            <p className="mt-1 text-xs text-zinc-500">Total Debit − Total Credit</p>
          </div>
        </section>

        {/* Master Ledger */}
        <section className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-400">
                <FileSpreadsheet size={19} />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-white">Master Ledger</h2>
                <p className="text-xs text-zinc-400">
                  Chronological billing, receipts, debit/credit note adjustments, and running balance.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleDownloadPDF}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:border-sky-500/50 hover:bg-zinc-800 hover:text-white"
              >
                <FileDown size={16} className="text-sky-400" />
                Download as PDF
              </button>

              <button
                type="button"
                onClick={() => setShowEntryForm((v) => !v)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
              >
                <CirclePlus size={16} />
                {showEntryForm ? "Close Entry Form" : "Add Ledger Entry"}
              </button>
            </div>
          </div>

          {/* Add Entry Form */}
          {showEntryForm && (
            <form
              onSubmit={handleAddEntry}
              className="mt-6 space-y-4 rounded-xl border border-zinc-800 bg-zinc-950 p-5"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Bill No / Cheque No <span className="text-rose-500">*</span>
                  </label>
                  <input
                    required
                    value={billOrChequeNo}
                    onChange={(e) => setBillOrChequeNo(e.target.value)}
                    placeholder="e.g. INV-2026-04 / CHQ-8841"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Debit (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={debit}
                    onChange={(e) => setDebit(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Credit (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={credit}
                    onChange={(e) => setCredit(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Notes Type
                  </label>
                  <select
                    value={noteCategory}
                    onChange={(e) => setNoteCategory(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                  >
                    <option value="NONE">None (Regular Bill / Receipt)</option>
                    <option value="DEBIT_NOTE">Debit Note</option>
                    <option value="CREDIT_NOTE">Credit Note</option>
                    <option value="OTHERS">Others</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEntryForm(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-zinc-400 hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  <IndianRupee size={14} />
                  {submitting ? "Saving..." : "Save Entry"}
                </button>
              </div>
            </form>
          )}

          {/* Master Ledger Table: date is auto-fetched on the server, note type is hidden. */}
          <div className="erp-scrollbar mt-6 overflow-x-auto rounded-xl border border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-950 text-xs uppercase text-zinc-400">
                <tr>
                  <th className="px-4 py-3.5">Sl No</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Bill No / Cheque No</th>
                  <th className="px-4 py-3.5 text-right">Debit</th>
                  <th className="px-4 py-3.5 text-right">Credit</th>
                  <th className="px-4 py-3.5 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80 bg-zinc-900/50">
                {entries.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-sm text-zinc-500"
                    >
                      No ledger entries yet. Click "Add Ledger Entry" to record a bill or payment.
                    </td>
                  </tr>
                ) : (
                  entries.map((row) => (
                    <tr
                      key={row._id || row.slNo}
                      className="hover:bg-zinc-800/40"
                    >
                      <td className="px-4 py-3 font-mono text-xs text-zinc-400">
                        {row.slNo}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-zinc-400">
                        {formatIndianDate(row.date)}
                      </td>
                      <td className="px-4 py-3 font-medium text-white">
                        {row.billOrChequeNo}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-sky-400">
                        {row.debit > 0 ? formatINR(row.debit) : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-emerald-400">
                        {row.credit > 0 ? formatINR(row.credit) : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-amber-300">
                        {formatINR(row.balance)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
