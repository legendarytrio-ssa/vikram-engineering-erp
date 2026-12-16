// models/MasterLedger.js
import mongoose from "mongoose";
import { baseOptions, othersField } from "../../../shared/common.js";

const { Schema } = mongoose;
const oid = Schema.Types.ObjectId;

const LedgerNoteSchema = new Schema(
  {
    category: {
      type: String,
      enum: ["NONE", "DEBIT_NOTE", "CREDIT_NOTE", "OTHERS"],
      default: "NONE",
    },
    text: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false }
);

const LedgerEntrySchema = new Schema(
  {
    slNo: { type: Number, required: true },
    billOrChequeNo: { type: String, required: true, trim: true },
    date: { type: Date, required: true, default: Date.now },
    debit: { type: Number, default: 0, min: 0 },   // Value delivered / invoice raised
    credit: { type: Number, default: 0, min: 0 },  // Payment received
    balance: { type: Number, default: 0 },         // Running balance: prev + debit - credit
    notes: {
      type: LedgerNoteSchema,
      default: () => ({ category: "NONE", text: "" }),
    },
    others: othersField,                           // Custom user-defined fields per row
  },
  baseOptions
);

const MasterLedgerSchema = new Schema(
  {
    client: {
      type: oid,
      ref: "Client",
      required: true,
      unique: true,
      index: true,
    },
    totalOrderBooked: {
      type: Number,
      default: 0,
      min: 0,
    },
    entries: [LedgerEntrySchema],
    others: othersField,
  },
  baseOptions
);

// Helper method to keep slNo and running balances accurate after any add/edit/delete
MasterLedgerSchema.methods.recalculate = function () {
  let runningBalance = 0;
  this.entries.forEach((entry, idx) => {
    entry.slNo = idx + 1;
    const debit = Number(entry.debit) || 0;
    const credit = Number(entry.credit) || 0;
    runningBalance = runningBalance + debit - credit;
    entry.balance = runningBalance;
  });
};

export default mongoose.model("MasterLedger", MasterLedgerSchema);