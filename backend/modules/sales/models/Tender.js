import mongoose from "mongoose"
const { Schema } = mongoose;
const oid = Schema.Types.ObjectId;
import { baseOptions, othersField, AttachmentSchema } from "../../../shared/common.js";


const TenderSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    clientEnquiryNo: { type: String, trim: true, required: true, default: "" },
    category: { type: String, enum: ["GOVT", "PVT", "MAIN_CONTRACTOR"], required: true },
    description: String,
    client: { type: oid, ref: "Client", required: true, index: true }, // replaces PartyType + PartyName
    lineItems: [{ type: oid, ref: "LineItem" }],
    // File Vaults
    tenderDocs: [AttachmentSchema],        // Initial bidding specs uploaded by Sales
    poDocs: [AttachmentSchema],            // Winning Purchase Orders uploaded by Sales
    status: {
      type: String,
      enum: ["PENDING", "APPLIED", "PO_ISSUED", "CEO_APPROVED", "LIVE", "REJECTED"],
      default: "PENDING",
      index: true,
    },
    // project: { type: oid, ref: "Project" }, // set when the tender goes LIVE
    others: othersField,
  },
  baseOptions
);

TenderSchema.index({ title: "text", code: "text" });
TenderSchema.index({ status: 1, createdAt: -1 });

// module.exports = mongoose.model("Tender", TenderSchema);
export default mongoose.model("Tender", TenderSchema);
