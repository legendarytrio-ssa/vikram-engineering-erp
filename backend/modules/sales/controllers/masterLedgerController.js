// controllers/masterLedgerController.js
import mongoose from "mongoose";
import Client from "../models/Client.js";
import MasterLedger from "../models/MasterLedger.js";
import Project from "../../../models/Project.js";
import Tender from "../models/Tender.js";

const ALLOWED_NOTE_CATEGORIES = ["NONE", "DEBIT_NOTE", "CREDIT_NOTE", "OTHERS"];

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

    const initialOrderBooked = Number(ledger.totalOrderBooked) || 0;
    const netOrderBooked = initialOrderBooked + totalDebitNotes - totalCreditNotes;
    const totalValueDelivered = grossDebit - totalCreditNotes;
    const totalPaymentDue = totalValueDelivered - totalPaymentReceived;

    return res.status(200).json({
      client,
      summary: {
        initialOrderBooked,
        totalOrderBooked: netOrderBooked,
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
    const { billOrChequeNo, date, debit = 0, credit = 0, notes, others } = req.body;

    if (!billOrChequeNo?.trim()) {
      return res.status(400).json({ error: "Bill No / Cheque No is required." });
    }

    // Normalize notes object (supports { category, text } or plain string)
    let normalizedNotes = { category: "NONE", text: "" };
    if (typeof notes === "string") {
      normalizedNotes = { category: notes.trim() ? "OTHERS" : "NONE", text: notes.trim() };
    } else if (notes && typeof notes === "object") {
      const cat = notes.category || "NONE";
      if (!ALLOWED_NOTE_CATEGORIES.includes(cat)) {
        return res.status(400).json({
          error: `Invalid note category. Allowed: ${ALLOWED_NOTE_CATEGORIES.join(", ")}`,
        });
      }
      normalizedNotes = {
        category: cat,
        text: typeof notes.text === "string" ? notes.text.trim() : "",
      };
    }

    const ledger = await MasterLedger.findOneAndUpdate(
      { client: clientId },
      { $setOnInsert: { client: clientId, totalOrderBooked: 0, entries: [] } },
      { upsert: true, new: true }
    );

    ledger.entries.push({
      slNo: ledger.entries.length + 1,
      billOrChequeNo: billOrChequeNo.trim(),
      date: date ? new Date(date) : new Date(),
      debit: Number(debit) || 0,
      credit: Number(credit) || 0,
      notes: normalizedNotes,
      others: others && Object.keys(others).length > 0 ? others : undefined,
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