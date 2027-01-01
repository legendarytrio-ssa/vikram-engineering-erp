import mongoose from "mongoose";
// Note: Added the .js extension required for ES module local imports
import { baseOptions, othersField, AttachmentSchema } from "../shared/common.js";

const { Schema } = mongoose;
const oid = Schema.Types.ObjectId;

const ProjectSchema = new Schema(
  {
    // ---------------------------------------------------
    // 1. CORE PROJECT DETAILS
    // ---------------------------------------------------
    projectCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    projectName: { type: String, required: true, trim: true },
    clientEnquiryNo: { type: String, trim: true, required: true, default: "" },
    shortDescription: { type: String, trim: true, default: "" },
    tender: { type: oid, ref: "Tender", required: true, unique: true }, // one tender -> one project
    client: { type: oid, ref: "Client", required: true, index: true },
    lineItems: [{ type: oid, ref: "LineItem" }],
    status: {
      type: String,
      enum: ["ACTIVE", "ON_HOLD", "COMPLETED", "CANCELLED"],
      default: "ACTIVE",
      index: true,
    },

    // ---------------------------------------------------
    // 2. SALES DEPARTMENT
    // ---------------------------------------------------
    salesData: {
      poDescription: String,
      // Sales Document Vault (Contracts, Handover notes, POs from client)
      documents: [AttachmentSchema], 
    },

    // ---------------------------------------------------
    // 3. OPERATIONS DEPARTMENT
    // ---------------------------------------------------
    operationsData: {
      // QC Document Vault (Site Surveys, Drawings, Inspection Logs)
      qcDocuments: [AttachmentSchema],       
      
      // Purchase Document Vault (Vendor Quotes, Material Approvals)
      purchaseDocuments: [AttachmentSchema], 
    },

    // ---------------------------------------------------
    // 4. FINANCE DEPARTMENT
    // ---------------------------------------------------
    financeData: {
      // Finance Document Vault (Final Invoices, Tax receipts)
      documents: [AttachmentSchema],
      // Payment detail proofs (uploads/downloads from Sales delivered view)
      paymentDetails: [AttachmentSchema],
      paymentStatus: {
        type: String,
        enum: ["PENDING", "RECEIVED", "PARTIAL"],
        default: "PENDING",
      },
    },

    // ---------------------------------------------------
    // 5. MISCELLANEOUS
    // ---------------------------------------------------
    others: othersField,
  },
  { 
    ...baseOptions, 
    toJSON: { flattenMaps: true, virtuals: true }, 
    toObject: { flattenMaps: true, virtuals: true } 
  }
);

// ---------------------------------------------------
// VIRTUALS (Relations to child schemas)
// ---------------------------------------------------
// The project never stores arrays of their ids; populate them when needed:
// Project.findById(id).populate("qualityRecords").populate("purchaseItems")
ProjectSchema.virtual("qualityRecords", { ref: "QualityControl", localField: "_id", foreignField: "project" });
ProjectSchema.virtual("purchaseItems", { ref: "ItemPurchase", localField: "_id", foreignField: "project" });

// Converted to ES6 default export
export default mongoose.model("Project", ProjectSchema);
