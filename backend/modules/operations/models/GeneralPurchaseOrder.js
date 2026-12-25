
import mongoose from "mongoose";
import {
  baseOptions,
  othersField,
} from "../../../shared/common.js";

const { Schema } = mongoose;
const oid = Schema.Types.ObjectId;

// ==================================================
// DOCUMENT SCHEMA
// ==================================================

const PurchaseOrderDocumentSchema = new Schema(
  {
    originalName: {
      type: String,
      required: true,
      trim: true,
    },
    key: {
      type: String,
      required: true,
      trim: true,
    },
    mimeType: {
      type: String,
      default: "",
    },
    size: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// ==================================================
// WORK DETAILS
// ==================================================

const WorkDetailsSchema = new Schema(
  {
    address: { type: String, trim: true, default: "" },
    contactNumber: { type: String, trim: true, default: "" },
    gstin: { type: String, trim: true, uppercase: true, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    msmeNumber: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

// ==================================================
// VENDOR DETAILS
// ==================================================

const VendorDetailsSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    address: { type: String, trim: true, default: "" },
    gstin: { type: String, trim: true, uppercase: true, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    phoneNumber: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

// ==================================================
// SHIPPING DETAILS
// ==================================================

const ShippingDetailsSchema = new Schema(
  {
    name: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    state: { type: String, trim: true, default: "" },
    stateCode: { type: String, trim: true, default: "" },
    gstin: { type: String, trim: true, uppercase: true, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    phoneNumber: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

// ==================================================
// PURCHASE ORDER LINE ITEM
// ==================================================

const PurchaseOrderItemSchema = new Schema(
  {
    lineItem: {
      type: oid,
      ref: "LineItem",
      required: true,
    },
    itemCode: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    hsnCode: { type: String, trim: true, default: "" },
    uom: { type: String, trim: true, default: "" },
    quantity: { type: Number, required: true, min: 0.01 },
    rate: { type: Number, required: true, min: 0 },
    amount: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: false }
);

// ==================================================
// GENERAL PURCHASE ORDER
// ==================================================

const GeneralPurchaseOrderSchema = new Schema(
  {
    purchaseOrderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    date: {
      type: Date,
      required: true,
      default: Date.now,
    },

    referenceNumber: {
      type: String,
      trim: true,
      default: "",
    },

    status: {
      type: String,
      enum: ["Placed","Cancel"],
      default: "Placed",
    },

    workDetails: {
      type: WorkDetailsSchema,
      default: () => ({}),
    },

    vendor: {
      type: oid,
      ref: "Vendor",
      required: true,
    },

    vendorDetails: {
      type: VendorDetailsSchema,
      required: true,
    },

    shippingDetails: {
      type: ShippingDetailsSchema,
      default: () => ({}),
    },

    lineItems: {
      type: [PurchaseOrderItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "A purchase order must contain at least one line item.",
      },
    },

    subTotal: {
      type: Number,
      min: 0,
      default: 0,
    },

    cgstPercentage: {
      type: Number,
      min: 0,
      default: 9,
    },

    cgstAmount: {
      type: Number,
      min: 0,
      default: 0,
    },

    sgstPercentage: {
      type: Number,
      min: 0,
      default: 9,
    },

    sgstAmount: {
      type: Number,
      min: 0,
      default: 0,
    },

    totalAmount: {
      type: Number,
      min: 0,
      default: 0,
    },

    termsAndConditions: {
      type: String,
      trim: true,
      default: "",
    },

    // Uploaded Purchase Order Documents
    docs: {
      type: [PurchaseOrderDocumentSchema],
      default: [],
    },

    others: othersField,
  },
  baseOptions
);

// ==================================================
// AUTOMATIC AMOUNT CALCULATION
// ==================================================

GeneralPurchaseOrderSchema.pre("validate", function () {
  let subTotal = 0;

  this.lineItems.forEach((item) => {
    item.amount = Number(
      (item.quantity * item.rate).toFixed(2)
    );

    subTotal += item.amount;
  });

  this.subTotal = Number(subTotal.toFixed(2));

  this.cgstAmount = Number(
    ((this.subTotal * this.cgstPercentage) / 100).toFixed(2)
  );

  this.sgstAmount = Number(
    ((this.subTotal * this.sgstPercentage) / 100).toFixed(2)
  );

  this.totalAmount = Number(
    (
      this.subTotal +
      this.cgstAmount +
      this.sgstAmount
    ).toFixed(2)
  );
});

// ==================================================
// EXPORT MODEL
// ==================================================

export default mongoose.model(
  "GeneralPurchaseOrder",
  GeneralPurchaseOrderSchema
);
