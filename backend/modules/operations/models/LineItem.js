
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

    specifications: {
      type: [SpecificationSchema],
      default: [],
    },

    others: othersField,
  },
  baseOptions
);

export default mongoose.model("LineItem", LineItemSchema);
