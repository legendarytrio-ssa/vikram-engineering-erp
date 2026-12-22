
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
    name: {
      type: String,
      required: true,
      trim: true,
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
