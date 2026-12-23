// controllers/masterLedgerController.js
import mongoose from "mongoose";
import Client from "../models/Client.js";
import MasterLedger from "../models/MasterLedger.js";
import Project from "../../../models/Project.js";
import Tender from "../models/Tender.js";

const ALLOWED_NOTE_CATEGORIES = ["NONE", "DEBIT_NOTE", "CREDIT_NOTE", "OTHERS"];

export const getFinancialYearSummary = async (req, res) => {
  try {
    const requestedYear = Number(req.query.fy);
    const now = new Date();
    const currentYear = now.getUTCMonth() >= 3 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
    const startYear = Number.isInteger(requestedYear) && requestedYear >= 2000 && requestedYear <= 2100
      ? requestedYear
      : currentYear;
    const start = new Date(Date.UTC(startYear, 3, 1));
    const end = new Date(Date.UTC(startYear + 1, 3, 1));

    const [summary] = await MasterLedger.aggregate([
      { $unwind: "$entries" },
      { $match: { "entries.date": { $lt: end } } },
      {
        $group: {
          _id: null,
          deliveredAllTime: { $sum: { $ifNull: ["$entries.debit", 0] } },
          creditNotesAllTime: {
            $sum: { $cond: [{ $eq: ["$entries.notes.category", "CREDIT_NOTE"] }, { $ifNull: ["$entries.credit", 0] }, 0] },
          },
          receivedAllTime: {
            $sum: { $cond: [{ $ne: ["$entries.notes.category", "CREDIT_NOTE"] }, { $ifNull: ["$entries.credit", 0] }, 0] },
          },
          deliveredThisYear: {
            $sum: { $cond: [{ $gte: ["$entries.date", start] }, { $ifNull: ["$entries.debit", 0] }, 0] },
          },
          creditNotesThisYear: {
            $sum: { $cond: [{ $and: [{ $gte: ["$entries.date", start] }, { $eq: ["$entries.notes.category", "CREDIT_NOTE"] }] }, { $ifNull: ["$entries.credit", 0] }, 0] },
          },
          receivedThisYear: {
            $sum: { $cond: [{ $and: [{ $gte: ["$entries.date", start] }, { $ne: ["$entries.notes.category", "CREDIT_NOTE"] }] }, { $ifNull: ["$entries.credit", 0] }, 0] },
          },
        },
      },
    ]);

    const delivered = summary?.deliveredAllTime || 0;
    const creditNotes = summary?.creditNotesAllTime || 0;
    const received = summary?.receivedAllTime || 0;
    return res.status(200).json({
      financialYear: `${startYear}-${String(startYear + 1).slice(-2)}`,
      delivered: summary?.deliveredThisYear || 0,
      creditNotes: summary?.creditNotesThisYear || 0,
      received: summary?.receivedThisYear || 0,
      outstandingAtYearEnd: delivered - creditNotes - received,
    });
  } catch (error) {
    console.error("Financial year summary error:", error);
    return res.status(500).json({ error: "Failed to load financial year summary." });
  }
};

// GET /api/sales/clients/:clientId/dashboard
export const getClientDashboard = async (req, res) => {
  try {
    const { clientId } = req.params;
    if (!mongoose.isValidObjectId(clientId)) {
      return res.status(400).json({ error: "Invalid client ID." });
    }

    const client = await Client.findById(clientId);
    if (!client) {
      return res.status(404).json({ error: "Client not found." });
    }

    const ledger = await MasterLedger.findOneAndUpdate(
      { client: clientId },
      { $setOnInsert: { client: clientId, totalOrderBooked: 0, entries: [] } },
      { upsert: true, new: true }
    );

    const [projects, tenders] = await Promise.all([
      Project.find({ client: clientId }).sort({ createdAt: -1 }),
      Tender.find({ client: clientId }).sort({ createdAt: -1 }),
    ]);

    let grossDebit = 0;
    let totalPaymentReceived = 0;
    let totalCreditNotes = 0;
    let totalDebitNotes = 0;

    for (const row of ledger.entries) {
      const debit = Number(row.debit) || 0;
      const credit = Number(row.credit) || 0;
      const noteCat = row.notes?.category || "NONE";

      grossDebit += debit;

      if (noteCat === "DEBIT_NOTE") {
        totalDebitNotes += debit;
      }

      if (noteCat === "CREDIT_NOTE") {
        totalCreditNotes += credit;
      } else {
        totalPaymentReceived += credit;
      }
    }

    const totalOrderBooked = Number(ledger.totalOrderBooked) || 0;
    const totalValueDelivered = grossDebit - totalCreditNotes;
    const totalPaymentDue = totalValueDelivered - totalPaymentReceived;

    return res.status(200).json({
      client,
      summary: {
        totalOrderBooked,
        totalDebitNotes,
        totalCreditNotes,
        totalValueDelivered,
        totalPaymentReceived,
        totalPaymentDue,
      },
      masterLedger: ledger,
      projects,
      tenders,
    });
  } catch (error) {
    console.error("Client dashboard fetch error:", error);
    return res.status(500).json({ error: "Failed to load client dashboard." });
  }
};

// POST /api/sales/clients/:clientId/ledger/entries
export const addLedgerEntry = async (req, res) => {
  try {
    const { clientId } = req.params;
    // Date is always auto-fetched on the server; custom fields are not accepted.
    const { billOrChequeNo, debit = 0, credit = 0, notes } = req.body;

    if (!billOrChequeNo?.trim()) {
      return res.status(400).json({ error: "Bill No / Cheque No is required." });
    }

    // Only the note type is recorded (used for summary totals; never displayed in the ledger).
    let noteCategory = "NONE";
    if (typeof notes === "string") {
      noteCategory = notes.trim() || "NONE";
    } else if (notes && typeof notes === "object") {
      noteCategory = notes.category || "NONE";
    }
    if (!ALLOWED_NOTE_CATEGORIES.includes(noteCategory)) {
      return res.status(400).json({
        error: `Invalid note category. Allowed: ${ALLOWED_NOTE_CATEGORIES.join(", ")}`,
      });
    }

    const ledger = await MasterLedger.findOneAndUpdate(
      { client: clientId },
      { $setOnInsert: { client: clientId, totalOrderBooked: 0, entries: [] } },
      { upsert: true, new: true }
    );

    ledger.entries.push({
      slNo: ledger.entries.length + 1,
      billOrChequeNo: billOrChequeNo.trim(),
      date: new Date(),
      debit: Number(debit) || 0,
      credit: Number(credit) || 0,
      notes: { category: noteCategory, text: "" },
    });

    ledger.recalculate();
    await ledger.save();

    return res.status(201).json(ledger);
  } catch (error) {
    return res.status(400).json({ error: error.message || "Failed to add ledger entry." });
  }
};

// DELETE /api/sales/clients/:clientId/ledger/entries/:entryId
export const deleteLedgerEntry = async (req, res) => {
  try {
    const { clientId, entryId } = req.params;
    const ledger = await MasterLedger.findOne({ client: clientId });
    if (!ledger) return res.status(404).json({ error: "Master ledger not found." });

    ledger.entries = ledger.entries.filter((e) => e._id.toString() !== entryId);
    ledger.recalculate();
    await ledger.save();

    return res.status(200).json(ledger);
  } catch (error) {
    return res.status(500).json({ error: "Failed to delete ledger entry." });
  }
};

// PATCH /api/sales/clients/:clientId/ledger/order-booked
export const updateOrderBooked = async (req, res) => {
  try {
    const { clientId } = req.params;
    const amount = Number(req.body.totalOrderBooked);

    if (Number.isNaN(amount) || amount < 0) {
      return res.status(400).json({ error: "Valid non-negative order booked value required." });
    }

    const ledger = await MasterLedger.findOneAndUpdate(
      { client: clientId },
      { $set: { totalOrderBooked: amount } },
      { upsert: true, new: true }
    );

    return res.status(200).json(ledger);
  } catch (error) {
    return res.status(400).json({ error: "Failed to update total order booked." });
  }
};
