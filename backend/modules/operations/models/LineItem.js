
import mongoose from "mongoose";
import { baseOptions, othersField } from "../../../shared/common.js";

const { Schema } = mongoose;

// ==================================================
// SPECIFICATION SCHEMA
// ==================================================

const SpecificationSchema = new Schema(
  {
    key: {
      type: String,
      required: true,
      trim: true,
    },

    value: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

// ==================================================
// PRICE CHANGE LOG SCHEMA
// ==================================================

const PriceChangeSchema = new Schema(
  {
    previousPrice: {
      type: Number,
      default: null,
      min: 0,
    },
    newPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
    source: {
      type: String,
      enum: ["TENDER_CREATION", "NEGOTIATION", "LINE_ITEM_CREATE", "LINE_ITEM_UPDATE"],
      default: "LINE_ITEM_UPDATE",
    },
    tender: {
      type: Schema.Types.ObjectId,
      ref: "Tender",
    },
  },
  { _id: false }
);

// ==================================================
// LINE ITEM SCHEMA
// ==================================================

const LineItemSchema = new Schema(
  {
    itemCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    hsnCode: {
      type: String,
      trim: true,
      default: "",
    },

    uom: {
      type: String,
      trim: true,
      default: "",
    },

    quantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    // Chronological log of every price change (price is per unit)
    priceHistory: {
      type: [PriceChangeSchema],
      default: [],
    },

    specifications: {
      type: [SpecificationSchema],
      default: [],
    },

    others: othersField,
  },
  baseOptions
);

export default mongoose.model("LineItem", LineItemSchema);
