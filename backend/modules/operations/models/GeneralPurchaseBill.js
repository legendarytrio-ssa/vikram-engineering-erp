
import mongoose from "mongoose";
import {
  baseOptions,
  othersField,
  AttachmentSchema,
} from "../../../shared/common.js";

const { Schema } = mongoose;

// ==================================================
// PURCHASE BILL ITEM SCHEMA
// ==================================================

const PurchaseBillItemSchema = new Schema(
  {
    lineItem: {
      type: Schema.Types.ObjectId,
      ref: "LineItem",
      required: true,
    },
    itemCode: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0.01,
    },
  },
  { _id: false }
);

// ==================================================
// GENERAL PURCHASE BILL SCHEMA
// ==================================================

const GeneralPurchaseBillSchema = new Schema(
  {
    billNo: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    vendor: {
      type: Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
    },

    billDate: {
      type: Date,
      required: true,
      default: Date.now,
    },

    lineItems: {
      type: [PurchaseBillItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "A purchase bill must contain at least one line item.",
      },
    },

    paymentStatus: {
      type: String,
      enum: ["PENDING", "PAID"],
      default: "PENDING",
    },

    // Uploaded bill documents and supporting attachments
    docs: {
      type: [AttachmentSchema],
      default: [],
    },

    remarks: {
      type: String,
      trim: true,
      default: "",
    },

    others: othersField,
  },
  baseOptions
);

export default mongoose.model(
  "GeneralPurchaseBill",
  GeneralPurchaseBillSchema
);
