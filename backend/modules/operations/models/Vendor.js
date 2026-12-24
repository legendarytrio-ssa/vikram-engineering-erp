
import mongoose from "mongoose";
import { baseOptions, othersField } from "../../../shared/common.js";

const { Schema } = mongoose;
const oid = Schema.Types.ObjectId;

const VendorSchema = new Schema(
  {
    // BASIC DETAILS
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

    // CONTACT DETAILS
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },

    phoneNumber: {
      type: String,
      trim: true,
      default: "",
    },

    // LOCATION DETAILS
    state: {
      type: String,
      trim: true,
      default: "",
    },

    stateCode: {
      type: String,
      trim: true,
      default: "",
    },

    address: {
      type: String,
      trim: true,
      default: "",
    },

    // TAX DETAILS
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },

    // ORDER DETAILS
    totalOrderBooked: {
      type: Number,
      default: 0,
      min: 0,
    },

    ongoingProjects: [
      {
        type: oid,
        ref: "Project",
      },
    ],

    // PAYMENT DETAILS
    totalPaymentDue: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalPaymentPaid: {
      type: Number,
      default: 0,
      min: 0,
    },

    others: othersField,
  },
  baseOptions
);

export default mongoose.model("Vendor", VendorSchema);
