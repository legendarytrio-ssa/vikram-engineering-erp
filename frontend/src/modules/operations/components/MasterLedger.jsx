
import { useCallback, useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  IndianRupee,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";

import {
  fetchVendorMasterLedger,
  addVendorLedgerEntry,
  editVendorLedgerEntry,
  deleteVendorLedgerEntry,
} from "../services/vendorService.js";

// ==================================================
// HELPERS
// ==================================================

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
};

const formatDate = (date) => {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getTodayDate = () => {
  const today = new Date();
  const offset = today.getTimezoneOffset();

  return new Date(today.getTime() - offset * 60000)
    .toISOString()
    .split("T")[0];
};

const getInitialForm = () => ({
  billOrChequeNo: "",
  date: getTodayDate(),
  transactionType: "CREDIT",
  amount: "",
});

// ==================================================
// MASTER LEDGER COMPONENT
// ==================================================

export default function MasterLedger({
  vendorId,
  onLedgerDataChange,
}) {
  const [ledger, setLedger] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);

  const [formData, setFormData] = useState(getInitialForm);

  // ==================================================
  // FETCH MASTER LEDGER
  // ==================================================

  const loadLedger = useCallback(
    async (isRefresh = false) => {
      if (!vendorId) {
        setError("Vendor ID is missing.");
        setLoading(false);
        return;
      }

      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const data = await fetchVendorMasterLedger(vendorId);

        setLedger(data);

        // Send latest ledger data to VendorDetails
        onLedgerDataChange?.(data);
      } catch (err) {
        setError(
          err.message || "Unable to fetch Master Ledger."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [vendorId, onLedgerDataChange]
  );

  useEffect(() => {
    loadLedger();
  }, [loadLedger]);

  // ==================================================
  // FORM HANDLERS
  // ==================================================

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const openAddForm = () => {
    setEditingEntry(null);
    setFormData(getInitialForm());
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (entry) => {
    const isDebit = Number(entry.debit) > 0;

    setEditingEntry(entry);

    setFormData({
      billOrChequeNo: entry.billOrChequeNo || "",
      date: entry.date
        ? new Date(entry.date).toISOString().split("T")[0]
        : getTodayDate(),
      transactionType: isDebit ? "DEBIT" : "CREDIT",
      amount: String(
        isDebit ? entry.debit : entry.credit
      ),
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const closeForm = () => {
    if (submitting) return;

    setShowForm(false);
    setEditingEntry(null);
    setFormData(getInitialForm());
  };

  // ==================================================
  // ADD / EDIT LEDGER ENTRY
  // ==================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const amount = Number(formData.amount);

    if (!formData.billOrChequeNo.trim()) {
      setError("Please enter the Bill/Cheque Number.");
      return;
    }

    if (
      !formData.amount ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setError("Please enter a valid amount greater than zero.");
      return;
    }

    if (!formData.date) {
      setError("Please select a transaction date.");
      return;
    }

    const entryData = {
      billOrChequeNo: formData.billOrChequeNo.trim(),
      date: formData.date,
      debit:
        formData.transactionType === "DEBIT" ? amount : 0,
      credit:
        formData.transactionType === "CREDIT" ? amount : 0,
    };

    try {
      setSubmitting(true);

      if (editingEntry) {
        await editVendorLedgerEntry(
          vendorId,
          editingEntry._id,
          entryData
        );

        setSuccess("Ledger entry updated successfully.");
      } else {
        await addVendorLedgerEntry(vendorId, entryData);

        setSuccess("Ledger entry added successfully.");
      }

      setShowForm(false);
      setEditingEntry(null);
      setFormData(getInitialForm());

      // Reload and synchronize updated ledger with parent
      await loadLedger(true);
    } catch (err) {
      setError(
        err.message || "Unable to save ledger entry."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ==================================================
  // DELETE LEDGER ENTRY
  // ==================================================

  const handleDelete = async (entry) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ledger entry "${entry.billOrChequeNo}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await deleteVendorLedgerEntry(
        vendorId,
        entry._id
      );

      setSuccess("Ledger entry deleted successfully.");

      // Reload and synchronize updated ledger with parent
      await loadLedger(true);
    } catch (err) {
      setError(
        err.message || "Unable to delete ledger entry."
      );
    }
  };

  // ==================================================
  // SUMMARY CALCULATIONS
  // ==================================================

  const entries = ledger?.entries || [];

  const totalPaymentPaid = entries.reduce(
    (total, entry) =>
      total + (Number(entry.debit) || 0),
    0
  );

  const totalPaymentDue =
    entries.length > 0
      ? Number(entries[entries.length - 1].balance) || 0
      : 0;

  // ==================================================
  // LOADING STATE
  // ==================================================

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/50">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-400" />

        <span className="ml-3 text-sm text-zinc-400">
          Loading Master Ledger...
        </span>
      </div>
    );
  }

  if (!ledger && error) {
    return (
      <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-6 text-center">
        <p className="text-sm text-red-400">{error}</p>

        <button
          onClick={() => loadLedger()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:bg-zinc-700"
        >
          <RefreshCw size={15} />
          Retry
        </button>
      </div>
    );
  }

  // ==================================================
  // MAIN UI
  // ==================================================

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen size={20} className="text-emerald-400" />

            <h2 className="text-xl font-semibold text-white">
              Master Ledger
            </h2>
          </div>

          <p className="mt-1 text-sm text-zinc-400">
            Vendor transaction history and payment records
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => loadLedger(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={openAddForm}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500"
          >
            <Plus size={16} />
            Add Entry
          </button>
        </div>
      </div>

      {/* ALERTS */}
      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
          {success}
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-zinc-400">
              Total Order Booked
            </p>

            <BookOpen size={18} className="text-emerald-400" />
          </div>

          <p className="mt-3 text-2xl font-semibold text-white">
            {formatCurrency(ledger?.totalOrderBooked)}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-zinc-400">
              Total Payment Paid
            </p>

            <ArrowDownLeft
              size={19}
              className="text-emerald-400"
            />
          </div>

          <p className="mt-3 text-2xl font-semibold text-emerald-400">
            {formatCurrency(totalPaymentPaid)}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-zinc-400">
              Total Payment Due
            </p>

            <IndianRupee
              size={18}
              className="text-amber-400"
            />
          </div>

          <p className="mt-3 text-2xl font-semibold text-amber-400">
            {formatCurrency(totalPaymentDue)}
          </p>
        </div>

      </div>

      {/* LEDGER TABLE */}
      <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">

        <div className="border-b border-zinc-800 px-5 py-4">
          <h3 className="font-semibold text-white">
            Transaction Records
          </h3>

          <p className="mt-1 text-xs text-zinc-400">
            {entries.length} transaction
            {entries.length !== 1 ? "s" : ""} recorded
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">

            <thead className="bg-zinc-800/60 text-xs uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-5 py-4">S.No.</th>
                <th className="px-5 py-4">Bill / Cheque No.</th>
                <th className="px-5 py-4">Date</th>
                <th className="px-5 py-4 text-right">Debit</th>
                <th className="px-5 py-4 text-right">Credit</th>
                <th className="px-5 py-4 text-right">Balance</th>
                <th className="px-5 py-4 text-center">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-zinc-800">

              {entries.length === 0 ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-5 py-16 text-center"
                  >
                    <BookOpen
                      size={30}
                      className="mx-auto mb-3 text-zinc-600"
                    />

                    <p className="font-medium text-zinc-300">
                      No transactions yet
                    </p>

                    <p className="mt-1 text-xs text-zinc-500">
                      Add your first ledger entry to get started.
                    </p>
                  </td>
                </tr>
              ) : (
                entries.map((entry, index) => (
                  <tr
                    key={entry._id}
                    className="transition hover:bg-zinc-800/40"
                  >
                    <td className="px-5 py-4 text-zinc-500">
                      {entry.slNo || index + 1}
                    </td>

                    <td className="px-5 py-4 font-medium text-zinc-200">
                      {entry.billOrChequeNo}
                    </td>

                    <td className="px-5 py-4 text-zinc-300">
                      {formatDate(entry.date)}
                    </td>

                    <td className="px-5 py-4 text-right tabular-nums text-red-400">
                      {Number(entry.debit) > 0
                        ? formatCurrency(entry.debit)
                        : "-"}
                    </td>

                    <td className="px-5 py-4 text-right tabular-nums text-emerald-400">
                      {Number(entry.credit) > 0
                        ? formatCurrency(entry.credit)
                        : "-"}
                    </td>

                    <td className="px-5 py-4 text-right font-semibold tabular-nums text-white">
                      {formatCurrency(entry.balance)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2">

                        <button
                          onClick={() => openEditForm(entry)}
                          title="Edit this ledger entry"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/20"
                        >
                          <Pencil size={13} />
                          Edit
                        </button>

                        <button
                          onClick={() => handleDelete(entry)}
                          title="Delete this ledger entry"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/20"
                        >
                          <Trash2 size={13} />
                          Delete
                        </button>

                      </div>
                    </td>
                  </tr>
                ))
              )}

            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT ENTRY MODAL */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">

          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl">

            {/* MODAL HEADER */}
            <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-white">
                  {editingEntry ? "Edit Ledger Entry" : "Add Ledger Entry"}
                </h3>

                <p className="mt-1 text-xs text-zinc-400">
                  Enter the transaction details below.
                </p>
              </div>

              <button
                onClick={closeForm}
                disabled={submitting}
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            {/* MODAL FORM */}
            <form onSubmit={handleSubmit} className="space-y-5 p-6">

              {/* BILL / CHEQUE NUMBER */}
              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-300">
                  Bill / Cheque Number
                </label>

                <input
                  type="text"
                  name="billOrChequeNo"
                  value={formData.billOrChequeNo}
                  onChange={handleInputChange}
                  placeholder="Enter bill or cheque number"
                  required
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500"
                />
              </div>

              {/* DATE */}
              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-zinc-300">
                  <Calendar size={15} />
                  Transaction Date
                </label>

                <input
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleInputChange}
                  required
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm text-white outline-none transition focus:border-emerald-500"
                />
              </div>

              {/* TRANSACTION TYPE */}
              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-300">
                  Transaction Type
                </label>

                <div className="grid grid-cols-2 gap-3">

                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        transactionType: "DEBIT",
                      }))
                    }
                    className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition ${
                      formData.transactionType === "DEBIT"
                        ? "border-red-500 bg-red-500/10 text-red-400"
                        : "border-zinc-700 text-zinc-400 hover:bg-zinc-800"
                    }`}
                  >
                    <ArrowDownLeft size={17} />
                    Debit (Payment)
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        transactionType: "CREDIT",
                      }))
                    }
                    className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition ${
                      formData.transactionType === "CREDIT"
                        ? "border-emerald-500 bg-emerald-500/10 text-emerald-400"
                        : "border-zinc-700 text-zinc-400 hover:bg-zinc-800"
                    }`}
                  >
                    <ArrowUpRight size={17} />
                    Credit (Supply)
                  </button>

                </div>

                <p className="mt-2 text-xs text-zinc-500">
                  Debit records payments made to the vendor.
                  Credit records material supplied by the vendor.
                </p>
              </div>

              {/* AMOUNT */}
              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-300">
                  Amount (₹)
                </label>

                <div className="relative">
                  <IndianRupee
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                  />

                  <input
                    type="number"
                    name="amount"
                    value={formData.amount}
                    onChange={handleInputChange}
                    placeholder="Enter amount"
                    min="0.01"
                    step="0.01"
                    required
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* FORM ERROR */}
              {error && (
                <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-400">
                  {error}
                </p>
              )}

              {/* FORM ACTIONS */}
              <div className="flex justify-end gap-3 border-t border-zinc-800 pt-5">

                <button
                  type="button"
                  onClick={closeForm}
                  disabled={submitting}
                  className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting && (
                    <Loader2 size={15} className="animate-spin" />
                  )}

                  {submitting
                    ? "Saving..."
                    : editingEntry
                      ? "Update Entry"
                      : "Save Entry"}
                </button>

              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
