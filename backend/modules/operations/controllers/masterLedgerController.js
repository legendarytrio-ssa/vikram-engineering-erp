import Vendor from "../models/Vendor.js";
import MasterLedger from "../models/MasterLedger.js";
// ==================================================
// MASTER LEDGER HELPERS
// ==================================================

const recalculateVendorLedger = async (ledger) => {
  // Keep entries in chronological order
  ledger.entries.sort(
    (a, b) => new Date(a.date) - new Date(b.date)
  );

  // Recalculate serial numbers and running balances
  ledger.recalculate();

  await ledger.save();

  // Calculate total payments made
  const totalPaymentPaid = ledger.entries.reduce(
    (total, entry) => total + (Number(entry.debit) || 0),
    0
  );

  // Final running balance represents the amount due
  const totalPaymentDue =
    ledger.entries.length > 0
      ? ledger.entries[ledger.entries.length - 1].balance
      : 0;

  await Vendor.findByIdAndUpdate(ledger.vendor, {
    totalPaymentDue,
    totalPaymentPaid,
  });

  return ledger;
};


const validateLedgerEntry = ({ billOrChequeNo, debit, credit, date }) => {
  if (!billOrChequeNo || !billOrChequeNo.trim()) {
    return "Bill/Cheque number is required.";
  }

  const debitAmount = Number(debit ?? 0);
  const creditAmount = Number(credit ?? 0);

  if (
    !Number.isFinite(debitAmount) ||
    !Number.isFinite(creditAmount) ||
    debitAmount < 0 ||
    creditAmount < 0
  ) {
    return "Debit and credit must be valid non-negative numbers.";
  }

  // Exactly one of debit or credit must be positive
  if (
    (debitAmount > 0 && creditAmount > 0) ||
    (debitAmount === 0 && creditAmount === 0)
  ) {
    return "Provide either a debit amount or a credit amount, not both.";
  }

  if (date && Number.isNaN(new Date(date).getTime())) {
    return "Invalid transaction date.";
  }

  return null;
};

// ==================================================
// GET VENDOR MASTER LEDGER
// ==================================================

export const getVendorMasterLedger = async (req, res) => {
  try {
    const { vendorId } = req.params;

    const vendor = await Vendor.findById(vendorId);

    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: "Vendor not found.",
      });
    }

    const ledger = await MasterLedger.findOne({
      vendor: vendorId,
    });

    if (!ledger) {
      return res.status(404).json({
        success: false,
        message: "Master Ledger not found for this vendor.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Master Ledger fetched successfully.",
      data: ledger,
    });

  } catch (error) {
    console.error("Get Vendor Master Ledger Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch Master Ledger.",
      error: error.message,
    });
  }
};

// ==================================================
// ADD MASTER LEDGER ENTRY
// ==================================================

export const addVendorLedgerEntry = async (req, res) => {
  try {
    const { vendorId } = req.params;
    const {
      billOrChequeNo,
      date,
      debit,
      credit,
      notes,
    } = req.body;

    const validationError = validateLedgerEntry({
      billOrChequeNo,
      debit,
      credit,
      date,
    });

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const ledger = await MasterLedger.findOne({
      vendor: vendorId,
    });

    if (!ledger) {
      return res.status(404).json({
        success: false,
        message: "Master Ledger not found.",
      });
    }

    ledger.entries.push({
      billOrChequeNo: billOrChequeNo.trim(),
      date: date || new Date(),
      debit: Number(debit ?? 0),
      credit: Number(credit ?? 0),
      notes: notes || {
        category: "NONE",
        text: "",
      },
    });

    await recalculateVendorLedger(ledger);

    return res.status(201).json({
      success: true,
      message: "Ledger entry added successfully.",
      data: ledger,
    });

  } catch (error) {
    console.error("Add Vendor Ledger Entry Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add ledger entry.",
      error: error.message,
    });
  }
};

// ==================================================
// EDIT MASTER LEDGER ENTRY
// ==================================================

export const editVendorLedgerEntry = async (req, res) => {
  try {
    const { vendorId, entryId } = req.params;

    const {
      billOrChequeNo,
      date,
      debit,
      credit,
      notes,
    } = req.body;

    const ledger = await MasterLedger.findOne({
      vendor: vendorId,
    });

    if (!ledger) {
      return res.status(404).json({
        success: false,
        message: "Master Ledger not found.",
      });
    }

    const entry = ledger.entries.id(entryId);

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "Ledger entry not found.",
      });
    }

    const updatedEntry = {
      billOrChequeNo:
        billOrChequeNo !== undefined
          ? billOrChequeNo
          : entry.billOrChequeNo,

      date: date !== undefined ? date : entry.date,

      debit: debit !== undefined ? debit : entry.debit,

      credit: credit !== undefined ? credit : entry.credit,
    };

    const validationError = validateLedgerEntry(updatedEntry);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    entry.billOrChequeNo = updatedEntry.billOrChequeNo.trim();
    entry.date = updatedEntry.date;
    entry.debit = Number(updatedEntry.debit);
    entry.credit = Number(updatedEntry.credit);

    if (notes !== undefined) {
      entry.notes = notes;
    }

    await recalculateVendorLedger(ledger);

    return res.status(200).json({
      success: true,
      message: "Ledger entry updated successfully.",
      data: ledger,
    });

  } catch (error) {
    console.error("Edit Vendor Ledger Entry Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update ledger entry.",
      error: error.message,
    });
  }
};

// ==================================================
// DELETE MASTER LEDGER ENTRY
// ==================================================

export const deleteVendorLedgerEntry = async (req, res) => {
  try {
    const { vendorId, entryId } = req.params;

    const ledger = await MasterLedger.findOne({
      vendor: vendorId,
    });

    if (!ledger) {
      return res.status(404).json({
        success: false,
        message: "Master Ledger not found.",
      });
    }

    const entry = ledger.entries.id(entryId);

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "Ledger entry not found.",
      });
    }

    entry.deleteOne();

    await recalculateVendorLedger(ledger);

    return res.status(200).json({
      success: true,
      message: "Ledger entry deleted successfully.",
      data: ledger,
    });

  } catch (error) {
    console.error("Delete Vendor Ledger Entry Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete ledger entry.",
      error: error.message,
    });
  }
};