
import mongoose from "mongoose";
import { baseOptions, othersField } from "../../../shared/common.js";

const { Schema } = mongoose;
const oid = Schema.Types.ObjectId;

const VendorSchema = new Schema(
  {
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
