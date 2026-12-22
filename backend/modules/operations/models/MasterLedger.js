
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
    slNo: {
      type: Number,
      required: true,
    },

    billOrChequeNo: {
      type: String,
      required: true,
      trim: true,
    },

    date: {
      type: Date,
      required: true,
      default: Date.now,
    },

    debit: {
      type: Number,
      default: 0,
      min: 0,
    },

    credit: {
      type: Number,
      default: 0,
      min: 0,
    },

    balance: {
      type: Number,
      default: 0,
    },

    notes: {
      type: LedgerNoteSchema,
      default: () => ({
        category: "NONE",
        text: "",
      }),
    },

    others: othersField,
  },
  baseOptions
);

const MasterLedgerSchema = new Schema(
  {
    vendor: {
      type: oid,
      ref: "Vendor",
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

// Recalculate serial numbers and running balances
// Balance = Previous Balance + Credit - Debit

MasterLedgerSchema.methods.recalculate = function () {
  let runningBalance = 0;

  this.entries.forEach((entry, idx) => {
    entry.slNo = idx + 1;

    const debit = Number(entry.debit) || 0;
    const credit = Number(entry.credit) || 0;

    runningBalance = runningBalance + credit - debit;

    entry.balance = runningBalance;
  });
};

export default mongoose.model("MasterLedgerVendor", MasterLedgerSchema);
