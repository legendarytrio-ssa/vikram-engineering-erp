
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Search,
  RefreshCw,
  Loader2,
  AlertCircle,
  Eye,
  Download,
  Bell,
  Send,
  X,
  Save,
  FileText,
  CalendarDays,
  Building2,
  Hash,
  CheckCircle2,
  Clock3,
} from "lucide-react";

import {
  fetchAllGeneralPurchaseBills,
  updateGeneralPurchaseBill,
  getGeneralPurchaseBillDocumentUrl,
} from "../../services/generalPurchaseBillService";

// ==================================================
// HELPERS
// ==================================================

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getVendorName = (vendor) => {
  if (!vendor) return "—";

  if (typeof vendor === "string") return vendor;

  return vendor.name || "—";
};

// ==================================================
// PAYMENT STATUS BADGE
// ==================================================

const PaymentStatusBadge = ({ status }) => {
  const paid = status === "PAID";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
        paid
          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
          : "border-amber-500/20 bg-amber-500/10 text-amber-400"
      }`}
    >
      {paid ? (
        <CheckCircle2 size={13} />
      ) : (
        <Clock3 size={13} />
      )}

      {paid ? "Paid" : "Pending"}
    </span>
  );
};

// ==================================================
// SMALL SQUARE ACTION BUTTON
// ==================================================

const DocumentAction = ({
  icon: Icon,
  title,
  onClick,
  disabled = false,
}) => {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-300 transition hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-400 disabled:cursor-not-allowed disabled:opacity-30"
    >
      <Icon size={15} />
    </button>
  );
};

// ==================================================
// EDIT GENERAL PURCHASE BILL MODAL
// ==================================================

const GeneralPurchaseBillModal = ({
  bill,
  onClose,
  onSave,
  saving,
}) => {
  const [formData, setFormData] = useState({
    billNo: bill.billNo || "",
    billDate: bill.billDate
      ? new Date(bill.billDate).toISOString().split("T")[0]
      : "",
    paymentStatus: bill.paymentStatus || "PENDING",
    remarks: bill.remarks || "",
    lineItems: (bill.lineItems || []).map((item) => ({
      ...item,
      quantity: item.quantity ?? "",
    })),
  });

  const handleChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleQuantityChange = (index, value) => {
    setFormData((prev) => ({
      ...prev,
      lineItems: prev.lineItems.map((item, i) =>
        i === index
          ? { ...item, quantity: value }
          : item
      ),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.billNo.trim()) {
      alert("Bill number is required.");
      return;
    }

    if (!formData.billDate) {
      alert("Bill date is required.");
      return;
    }

    const invalidQuantity = formData.lineItems.some(
      (item) =>
        !Number.isFinite(Number(item.quantity)) ||
        Number(item.quantity) <= 0
    );

    if (invalidQuantity) {
      alert("All line item quantities must be greater than zero.");
      return;
    }

    onSave({
      billNo: formData.billNo.trim(),
      billDate: formData.billDate,
      paymentStatus: formData.paymentStatus,
      remarks: formData.remarks,
      lineItems: formData.lineItems.map((item) => ({
        lineItem: item.lineItem?._id || item.lineItem,
        itemCode: item.itemCode,
        name: item.name,
        quantity: Number(item.quantity),
      })),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">
              Purchase Bill Details
            </h2>

            <p className="mt-1 text-xs text-zinc-500">
              Edit bill information and payment status
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
          >
            <X size={19} />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex-1 space-y-6 overflow-y-auto p-6">
            {/* Basic Details */}
            <div>
              <h3 className="mb-4 text-sm font-semibold text-zinc-200">
                Basic Information
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs text-zinc-400">
                    Bill Number
                  </label>

                  <input
                    value={formData.billNo}
                    onChange={(e) =>
                      handleChange("billNo", e.target.value)
                    }
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none transition focus:border-emerald-500"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-zinc-400">
                    Vendor
                  </label>

                  <div className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-400">
                    <Building2 size={15} />
                    {getVendorName(bill.vendor)}
                  </div>

                  <p className="mt-1 text-[11px] text-zinc-600">
                    Vendor cannot be changed here.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-zinc-400">
                    Bill Date
                  </label>

                  <input
                    type="date"
                    value={formData.billDate}
                    onChange={(e) =>
                      handleChange("billDate", e.target.value)
                    }
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-500"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-zinc-400">
                    Payment Status
                  </label>

                  <select
                    value={formData.paymentStatus}
                    onChange={(e) =>
                      handleChange("paymentStatus", e.target.value)
                    }
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-500"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="PAID">Paid</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Line Items */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-zinc-200">
                  Line Items
                </h3>

                <span className="text-xs text-zinc-500">
                  {formData.lineItems.length} items
                </span>
              </div>

              <div className="overflow-hidden rounded-xl border border-zinc-800">
                <div className="grid grid-cols-[1fr_100px] gap-3 border-b border-zinc-800 bg-zinc-950 px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  <span>Item</span>
                  <span>Required Qty.</span>
                </div>

                {formData.lineItems.length === 0 ? (
                  <div className="p-5 text-center text-sm text-zinc-500">
                    No line items found.
                  </div>
                ) : (
                  formData.lineItems.map((item, index) => (
                    <div
                      key={item.lineItem?._id || item.lineItem || index}
                      className="grid grid-cols-[1fr_100px] items-center gap-3 border-b border-zinc-800/70 px-4 py-3 last:border-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-zinc-200">
                          {item.name}
                        </p>

                        <p className="mt-1 text-xs text-zinc-500">
                          {item.itemCode || "No item code"}
                        </p>
                      </div>

                      <input
                        type="number"
                        min="0.01"
                        step="any"
                        value={item.quantity}
                        onChange={(e) =>
                          handleQuantityChange(index, e.target.value)
                        }
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-sm text-zinc-100 outline-none focus:border-emerald-500"
                        required
                      />
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Remarks */}
            <div>
              <label className="mb-1.5 block text-xs text-zinc-400">
                Remarks
              </label>

              <textarea
                rows={3}
                value={formData.remarks}
                onChange={(e) =>
                  handleChange("remarks", e.target.value)
                }
                placeholder="Add remarks..."
                className="w-full resize-none rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-emerald-500"
              />
            </div>

            {/* Documents */}
            <div>
              <h3 className="mb-3 text-sm font-semibold text-zinc-200">
                Attached Documents
              </h3>

              {bill.docs?.length ? (
                <div className="space-y-2">
                  {bill.docs.map((doc, index) => (
                    <div
                      key={doc._id || index}
                      className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-950 p-3"
                    >
                      <FileText
                        size={17}
                        className="shrink-0 text-emerald-400"
                      />

                      <span className="truncate text-sm text-zinc-300">
                        {doc.originalName || doc.name || "Document"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-lg border border-dashed border-zinc-800 p-4 text-center text-xs text-zinc-500">
                  No documents attached.
                </p>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-zinc-800 bg-zinc-950/50 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}

              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==================================================
// GENERAL PURCHASE BILL DIRECTORY
// ==================================================

export default function GeneralPurchaseBillDirectory() {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [selectedBill, setSelectedBill] = useState(null);
  const [saving, setSaving] = useState(false);
  const [documentLoading, setDocumentLoading] = useState("");

  // ------------------------------------------------
  // FETCH BILLS
  // ------------------------------------------------

  const loadBills = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await fetchAllGeneralPurchaseBills();
      setBills(data);
    } catch (err) {
      setError(
        err.message || "Unable to load general purchase bills."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBills();
  }, [loadBills]);

  // ------------------------------------------------
  // SEARCH
  // ------------------------------------------------

  const filteredBills = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return bills;

    return bills.filter((bill) => {
      const billNo = bill.billNo || "";
      const vendorName = getVendorName(bill.vendor);
      const status = bill.paymentStatus || "";

      return (
        billNo.toLowerCase().includes(term) ||
        vendorName.toLowerCase().includes(term) ||
        status.toLowerCase().includes(term)
      );
    });
  }, [bills, search]);

  // ------------------------------------------------
  // SAVE EDITED BILL
  // ------------------------------------------------

  const handleSaveBill = async (updatedData) => {
    if (!selectedBill) return;

    try {
      setSaving(true);

      await updateGeneralPurchaseBill(
        selectedBill._id,
        updatedData
      );

      setBills((prev) =>
        prev.map((bill) =>
          bill._id === selectedBill._id
            ? { ...bill, ...updatedData }
            : bill
        )
      );

      setSelectedBill(null);
    } catch (err) {
      alert(err.message || "Unable to update purchase bill.");
    } finally {
      setSaving(false);
    }
  };

  // ------------------------------------------------
  // DOCUMENT ACTION
  // ------------------------------------------------

  const handleDocumentAction = async (bill, disposition) => {
    const document = bill.docs?.[0];

    if (!document?._id) {
      alert("No document is available for this bill.");
      return;
    }

    const tab = window.open("about:blank", "_blank");

    if (tab) {
      tab.opener = null;
    }

    try {
      setDocumentLoading(`${bill._id}-${disposition}`);

      const result = await getGeneralPurchaseBillDocumentUrl(
        bill._id,
        document._id,
        disposition
      );

      if (!result?.url) {
        throw new Error("Document URL was not returned.");
      }

      if (tab) {
        tab.location.href = result.url;
      } else {
        window.location.href = result.url;
      }
    } catch (err) {
      if (tab) tab.close();

      alert(err.message || "Unable to open document.");
    } finally {
      setDocumentLoading("");
    }
  };

  // ------------------------------------------------
  // LOADING STATE
  // ------------------------------------------------

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-zinc-400">
          <Loader2
            size={20}
            className="animate-spin text-emerald-400"
          />
          Loading purchase bills...
        </div>
      </div>
    );
  }

  // ------------------------------------------------
  // MAIN UI
  // ------------------------------------------------

  return (
    <div className="min-h-screen bg-zinc-950 px-4 py-6 text-zinc-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1500px] space-y-6">

        {/* PAGE HEADER */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-zinc-100">
              General Purchase Bills
            </h1>

            <p className="mt-1 text-sm text-zinc-500">
              Manage bills, payment status and finance submissions.
            </p>
          </div>

          <button
            type="button"
            onClick={loadBills}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm text-zinc-300 transition hover:border-emerald-500/40 hover:text-emerald-400"
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>

        {/* ERROR */}
        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            <AlertCircle size={18} />
            <span>{error}</span>

            <button
              type="button"
              onClick={loadBills}
              className="ml-auto text-xs font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* SEARCH + COUNT */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-sm">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bill number, vendor or status..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2.5 pl-10 pr-4 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-emerald-500/50"
            />
          </div>

          <p className="text-xs text-zinc-500">
            Showing{" "}
            <span className="font-semibold text-zinc-300">
              {filteredBills.length}
            </span>{" "}
            of {bills.length} bills
          </p>
        </div>

        {/* TABLE */}
        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/60">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-950/70">
                  <th className="w-16 px-4 py-4 text-center text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    Sl. No.
                  </th>

                  <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Bill No.
                  </th>

                  <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Details
                  </th>

                  <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Vendor Name
                  </th>

                  <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Payment Status
                  </th>

                  <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Payment Details
                  </th>

                  <th className="px-4 py-4 text-center text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Finance
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-zinc-800/70">
                {filteredBills.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-16 text-center">
                      <div className="flex flex-col items-center">
                        <FileText
                          size={30}
                          className="mb-3 text-zinc-700"
                        />

                        <p className="text-sm font-medium text-zinc-300">
                          No purchase bills found
                        </p>

                        <p className="mt-1 text-xs text-zinc-500">
                          Try changing your search.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredBills.map((bill, index) => {
                    const hasDocuments =
                      bill.docs?.length > 0 &&
                      Boolean(bill.docs[0]?._id);

                    const viewing =
                      documentLoading === `${bill._id}-inline`;

                    const downloading =
                      documentLoading === `${bill._id}-attachment`;

                    return (
                      <tr
                        key={bill._id}
                        className="transition hover:bg-zinc-800/30"
                      >
                        {/* SL NO */}
                        <td className="px-4 py-4 text-center text-xs tabular-nums text-zinc-500">
                          {index + 1}
                        </td>

                        {/* BILL NUMBER */}
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <Hash
                              size={14}
                              className="text-zinc-600"
                            />

                            <span className="text-sm font-semibold text-zinc-200">
                              {bill.billNo || "—"}
                            </span>
                          </div>

                          <p className="mt-1 pl-5 text-[11px] text-zinc-500">
                            {formatDate(bill.billDate)}
                          </p>
                        </td>

                        {/* VIEW DETAILS */}
                        <td className="px-4 py-4">
                          <button
                            type="button"
                            onClick={() => setSelectedBill(bill)}
                            className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-400 transition hover:border-emerald-500/40 hover:bg-emerald-500/15"
                          >
                            <Eye size={14} />
                            View Details
                          </button>
                        </td>

                        {/* VENDOR */}
                        <td className="px-4 py-4">
                          <span className="text-sm text-zinc-300">
                            {getVendorName(bill.vendor)}
                          </span>
                        </td>

                        {/* PAYMENT STATUS */}
                        <td className="px-4 py-4">
                          <PaymentStatusBadge
                            status={bill.paymentStatus}
                          />
                        </td>

                        {/* PAYMENT DETAILS */}
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <DocumentAction
                              icon={Eye}
                              title="View document"
                              disabled={!hasDocuments || viewing}
                              onClick={() =>
                                handleDocumentAction(bill, "inline")
                              }
                            />

                            <DocumentAction
                              icon={Download}
                              title="Download document"
                              disabled={!hasDocuments || downloading}
                              onClick={() =>
                                handleDocumentAction(
                                  bill,
                                  "attachment"
                                )
                              }
                            />

                            <DocumentAction
                              icon={Bell}
                              title="Reminder (Coming soon)"
                              disabled
                            />
                          </div>

                          <p className="mt-1.5 text-[10px] text-zinc-600">
                            {bill.docs?.length || 0} document(s)
                          </p>
                        </td>

                        {/* SEND TO FINANCE */}
                        <td className="px-4 py-4 text-center">
                          <button
                            type="button"
                            disabled
                            title="Coming soon"
                            className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800/70 px-3 py-2 text-xs font-medium text-zinc-500 opacity-70"
                          >
                            <Send size={13} />
                            Send
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* TABLE FOOTER */}
          <div className="flex items-center justify-between border-t border-zinc-800 bg-zinc-950/40 px-4 py-3">
            <p className="text-xs text-zinc-500">
              General Purchase Bills Directory
            </p>

            <p className="text-xs text-zinc-500">
              Total:{" "}
              <span className="font-semibold text-zinc-300">
                {bills.length}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* EDIT MODAL */}
      {selectedBill && (
        <GeneralPurchaseBillModal
          bill={selectedBill}
          onClose={() => setSelectedBill(null)}
          onSave={handleSaveBill}
          saving={saving}
        />
      )}
    </div>
  );
}
