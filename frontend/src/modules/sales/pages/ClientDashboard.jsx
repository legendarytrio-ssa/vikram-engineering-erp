import { useEffect, useMemo, useState } from "react";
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
  Trash2,
  UserCheck,
} from "lucide-react";
import salesApi from "../services/salesApi";

const TYPE_STYLES = {
  GOVT: "bg-sky-500/10 text-sky-400 border-sky-500/20",
  PVT: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  MAIN_CONTRACTOR: "bg-amber-500/10 text-amber-400 border-amber-500/20",
};

const NOTE_BADGES = {
  DEBIT_NOTE: {
    label: "Debit Note",
    style: "bg-sky-500/10 text-sky-400 border-sky-500/20",
  },
  CREDIT_NOTE: {
    label: "Credit Note",
    style: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  },
  OTHERS: {
    label: "Note",
    style: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  },
};

const formatINR = (val) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(val) || 0);

export default function ClientDashboard() {
  const { clientId } = useParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [editingOrder, setEditingOrder] = useState(false);
  const [orderInput, setOrderInput] = useState("");

  const [showEntryForm, setShowEntryForm] = useState(false);
  const [billOrChequeNo, setBillOrChequeNo] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [debit, setDebit] = useState("");
  const [credit, setCredit] = useState("");
  const [noteCategory, setNoteCategory] = useState("NONE");
  const [noteText, setNoteText] = useState("");
  const [customFields, setCustomFields] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await salesApi.get(`/clients/${clientId}/dashboard`);
      setData(res.data);
      setOrderInput(
        String(res.data?.summary?.initialOrderBooked ?? res.data?.summary?.totalOrderBooked ?? 0)
      );
    } catch (err) {
      console.error("Failed to fetch client dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [clientId]);

  const dynamicColumns = useMemo(() => {
    const entries = data?.masterLedger?.entries || [];
    const keys = new Set();
    entries.forEach((entry) => {
      if (entry.others && typeof entry.others === "object") {
        Object.keys(entry.others).forEach((k) => keys.add(k));
      }
    });
    return Array.from(keys);
  }, [data]);

  // Plain ASCII number formatter for jsPDF (default PDF fonts do not render the ₹ symbol cleanly)
  const formatPdfAmount = (val) =>
    new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(val) || 0);

  const handleDownloadPDF = () => {
    if (!client) return;

    // Switch to landscape automatically if the user added more than 2 custom columns
    const orientation = dynamicColumns.length > 2 ? "landscape" : "portrait";
    const doc = new jsPDF({ orientation, unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();

    // 1. Top Accent Bar & Main Heading ("Bikram-Engineering")
    doc.setFillColor(16, 185, 129); // Emerald accent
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

    // 2. Subheading: Client Company Name & Contact Number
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

    // 3. Compact Summary Line
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, 40, pageWidth - 28, 12, 2, 2, "FD");

    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    const summaryText = [
      `Order Booked: Rs. ${formatPdfAmount(summary.totalOrderBooked)}`,
      `Delivered: Rs. ${formatPdfAmount(summary.totalValueDelivered)}`,
      `Received: Rs. ${formatPdfAmount(summary.totalPaymentReceived)}`,
      `Payment Due: Rs. ${formatPdfAmount(summary.totalPaymentDue)}`,
    ].join("    •    ");
    doc.text(summaryText, 18, 47.5);

    // 4. Master Ledger Table
    const tableHead = [
      [
        "Sl No",
        "Date",
        "Bill / Cheque No",
        "Debit (Rs.)",
        "Credit (Rs.)",
        "Balance (Rs.)",
        "Notes",
        ...dynamicColumns,
      ],
    ];

    const tableBody = entries.map((row) => {
      let noteCell = "—";
      const cat = row.notes?.category;
      const txt = row.notes?.text;
      if (cat && cat !== "NONE") {
        const label =
          cat === "DEBIT_NOTE"
            ? "Debit Note"
            : cat === "CREDIT_NOTE"
              ? "Credit Note"
              : "Note";
        noteCell = txt ? `[${label}] ${txt}` : `[${label}]`;
      } else if (txt) {
        noteCell = txt;
      }

      return [
        row.slNo,
        new Date(row.date).toLocaleDateString("en-IN"),
        row.billOrChequeNo,
        row.debit > 0 ? formatPdfAmount(row.debit) : "—",
        row.credit > 0 ? formatPdfAmount(row.credit) : "—",
        formatPdfAmount(row.balance),
        noteCell,
        ...dynamicColumns.map((col) => row.others?.[col] ?? "—"),
      ];
    });

    const tableFoot = [
      [
        "",
        "",
        "TOTAL",
        formatPdfAmount(summary.totalValueDelivered),
        formatPdfAmount(summary.totalPaymentReceived),
        formatPdfAmount(summary.totalPaymentDue),
        "",
        ...dynamicColumns.map(() => ""),
      ],
    ];

    autoTable(doc, {
      startY: 57,
      head: tableHead,
      body:
        tableBody.length > 0
          ? tableBody
          : [["—", "—", "No ledger entries recorded", "—", "—", "—", "—"]],
      foot: tableBody.length > 0 ? tableFoot : undefined,
      theme: "grid",
      styles: {
        font: "helvetica",
        fontSize: 8.5,
        cellPadding: 3,
        textColor: [30, 41, 59],
        lineColor: [203, 213, 225],
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      footStyles: {
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
        fontStyle: "bold",
      },
      columnStyles: {
        0: { halign: "center", cellWidth: 13 },
        1: { cellWidth: 22 },
        3: { halign: "right" },
        4: { halign: "right" },
        5: { halign: "right", fontStyle: "bold" },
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

  const handleSaveOrderBooked = async () => {
    try {
      await salesApi.patch(`/clients/${clientId}/ledger/order-booked`, {
        totalOrderBooked: Number(orderInput) || 0,
      });
      setEditingOrder(false);
      fetchDashboard();
    } catch (err) {
      console.error("Failed to update order booked:", err);
    }
  };

  const addCustomField = () => {
    setCustomFields((prev) => [...prev, { id: crypto.randomUUID(), key: "", value: "" }]);
  };

  const updateCustomField = (id, field, val) => {
    setCustomFields((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: val } : item))
    );
  };

  const removeCustomField = (id) => {
    setCustomFields((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddEntry = async (e) => {
    e.preventDefault();
    if (!billOrChequeNo.trim()) return;

    const othersObj = customFields.reduce((acc, item) => {
      if (item.key.trim()) acc[item.key.trim()] = item.value.trim();
      return acc;
    }, {});

    setSubmitting(true);
    try {
      await salesApi.post(`/clients/${clientId}/ledger/entries`, {
        billOrChequeNo: billOrChequeNo.trim(),
        date,
        debit: Number(debit) || 0,
        credit: Number(credit) || 0,
        notes: {
          category: noteCategory,
          text: noteText.trim(),
        },
        others: Object.keys(othersObj).length > 0 ? othersObj : undefined,
      });

      setBillOrChequeNo("");
      setDebit("");
      setCredit("");
      setNoteCategory("NONE");
      setNoteText("");
      setCustomFields([]);
      setShowEntryForm(false);
      fetchDashboard();
    } catch (err) {
      console.error("Failed to add ledger entry:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEntry = async (entryId) => {
    try {
      await salesApi.delete(`/clients/${clientId}/ledger/entries/${entryId}`);
      fetchDashboard();
    } catch (err) {
      console.error("Failed to delete entry:", err);
    }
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
        <p>Client record not found.</p>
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

        {/* 4 Financial KPI Cards */}
        <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <span>Total Order Booked</span>
              <button
                type="button"
                onClick={() => setEditingOrder((v) => !v)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                title="Edit Initial Order Booked"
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
              <>
                <p className="mt-3 text-2xl font-bold text-white">
                  {formatINR(summary.totalOrderBooked)}
                </p>
                {(summary.totalCreditNotes > 0 || summary.totalDebitNotes > 0) && (
                  <p className="mt-1 text-xs text-zinc-500">
                    Initial: {formatINR(summary.initialOrderBooked)}
                    {summary.totalDebitNotes > 0 && ` + DN ${formatINR(summary.totalDebitNotes)}`}
                    {summary.totalCreditNotes > 0 && ` − CN ${formatINR(summary.totalCreditNotes)}`}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Total Value Delivered
            </p>
            <p className="mt-3 text-2xl font-bold text-sky-400">
              {formatINR(summary.totalValueDelivered)}
            </p>
            <p className="mt-1 text-xs text-zinc-500">Net Billed Value</p>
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
                  Chronological billing, receipts, debit/credit notes, running balance, and custom fields.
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
                    Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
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
              </div>

              <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-3">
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

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Notes / Adjustment Reason
                  </label>
                  <input
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="e.g. Order value reduced from ₹10,000 to ₹9,000 as per revised PO"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-400">
                    Additional Custom Columns (Optional)
                  </span>
                  <button
                    type="button"
                    onClick={addCustomField}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                  >
                    <CirclePlus size={14} /> Add Custom Field
                  </button>
                </div>

                {customFields.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {customFields.map((cf) => (
                      <div key={cf.id} className="flex gap-2">
                        <input
                          value={cf.key}
                          onChange={(e) => updateCustomField(cf.id, "key", e.target.value)}
                          placeholder="Column name (e.g. Bank Ref)"
                          className="w-1/3 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
                        />
                        <input
                          value={cf.value}
                          onChange={(e) => updateCustomField(cf.id, "value", e.target.value)}
                          placeholder="Value"
                          className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
                        />
                        <button
                          type="button"
                          onClick={() => removeCustomField(cf.id)}
                          className="p-2 text-zinc-500 hover:text-rose-400"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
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

          <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-950 text-xs uppercase text-zinc-400">
                <tr>
                  <th className="px-4 py-3.5">Sl No</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Bill No / Cheque No</th>
                  <th className="px-4 py-3.5 text-right">Debit</th>
                  <th className="px-4 py-3.5 text-right">Credit</th>
                  <th className="px-4 py-3.5 text-right">Balance</th>
                  <th className="px-4 py-3.5">Notes</th>
                  {dynamicColumns.map((col) => (
                    <th key={col} className="px-4 py-3.5">
                      {col}
                    </th>
                  ))}
                  {/* <th className="px-4 py-3.5 text-right">Action</th> */}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80 bg-zinc-900/50">
                {entries.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8 + dynamicColumns.length}
                      className="px-4 py-10 text-center text-sm text-zinc-500"
                    >
                      No ledger entries yet. Click "Add Ledger Entry" to record a bill, payment, or debit/credit note.
                    </td>
                  </tr>
                ) : (
                  entries.map((row) => (
                    <tr key={row._id || row.slNo} className="hover:bg-zinc-800/40">
                      <td className="px-4 py-3 font-mono text-xs text-zinc-400">{row.slNo}</td>
                      <td className="px-4 py-3 text-zinc-300">
                        {new Date(row.date).toLocaleDateString("en-IN")}
                      </td>
                      <td className="px-4 py-3 font-medium text-white">{row.billOrChequeNo}</td>
                      <td className="px-4 py-3 text-right font-mono text-sky-400">
                        {row.debit > 0 ? formatINR(row.debit) : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-emerald-400">
                        {row.credit > 0 ? formatINR(row.credit) : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-amber-300">
                        {formatINR(row.balance)}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {row.notes?.category && row.notes.category !== "NONE" ? (
                          <div className="flex flex-col gap-1">
                            <span
                              className={`w-fit rounded-full border px-2 py-0.5 text-[11px] font-semibold ${NOTE_BADGES[row.notes.category]?.style || ""
                                }`}
                            >
                              {NOTE_BADGES[row.notes.category]?.label || row.notes.category}
                            </span>
                            {row.notes.text && (
                              <span className="text-zinc-400">{row.notes.text}</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-zinc-500">{row.notes?.text || "—"}</span>
                        )}
                      </td>
                      {dynamicColumns.map((col) => (
                        <td key={col} className="px-4 py-3 text-xs text-zinc-300">
                          {row.others?.[col] ?? "—"}
                        </td>
                      ))}
                      {/* <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(row._id)}
                          className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400"
                          title="Delete entry"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td> */}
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