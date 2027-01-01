import mongoose from "mongoose";
import Tender from "../models/Tender.js";
import Client from "../models/Client.js";
import Project from "../../../models/Project.js";
import LineItem from "../../operations/models/LineItem.js";
import { uploadFilesToTigris, deleteFileFromTigris, getDownloadUrl, getViewUrl } from "../../../utils/tigrisHelper.js";

export const getTenders = async (req, res) => {
  try {
    const tenders = await Tender.find()
      .sort({ createdAt: -1 })
      .populate("client")
      .populate("lineItems");

    return res.status(200).json(tenders);
  } catch (error) {
    console.error("Fetch tenders error:", error);

    return res.status(500).json({
      error: "Server error fetching tenders.",
    });
  }
};

export const updateTenderDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = {};

    if (Object.hasOwn(req.body, "title")) {
      if (typeof req.body.title !== "string" || !req.body.title.trim()) {
        return res.status(400).json({ error: "Title is required." });
      }
      updates.title = req.body.title.trim();
    }
    if (Object.hasOwn(req.body, "description")) {
      if (typeof req.body.description !== "string") {
        return res.status(400).json({ error: "Description must be a string." });
      }
      updates.description = req.body.description.trim();
    }
    if (Object.hasOwn(req.body, "clientEnquiryNo")) {
      if (typeof req.body.clientEnquiryNo !== "string" || !req.body.clientEnquiryNo.trim()) {
        return res.status(400).json({ error: "Client Enquiry No is required." });
      }
      updates.clientEnquiryNo = req.body.clientEnquiryNo.trim();
    }
    if (Object.hasOwn(req.body, "others")) {
      if (!req.body.others || typeof req.body.others !== "object" || Array.isArray(req.body.others)) {
        return res.status(400).json({ error: "Other tender details must be an object." });
      }
      updates.others = req.body.others;
    }
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: "Provide a title or description to update." });
    }

    const tender = await Tender.findByIdAndUpdate(id, { $set: updates }, {
      new: true,
      runValidators: true,
    }).populate("client");
    if (!tender) return res.status(404).json({ error: "Tender not found." });

    if (tender.status === "LIVE") {
      const projectUpdates = {};
      if (Object.hasOwn(updates, "title")) projectUpdates.projectName = updates.title;
      if (Object.hasOwn(updates, "description")) projectUpdates.shortDescription = updates.description;
      if (Object.hasOwn(updates, "clientEnquiryNo")) projectUpdates.clientEnquiryNo = updates.clientEnquiryNo;
      if (updates.others) {
        for (const [key, value] of Object.entries(updates.others)) {
          projectUpdates[`others.${key}`] = value;
        }
      }
      if (Object.keys(projectUpdates).length) {
        const project = await Project.findOneAndUpdate(
          { tender: tender._id },
          { $set: projectUpdates },
          { new: true, runValidators: true },
        );
        if (!project) {
          console.error(`Live tender ${tender._id} has no linked project to synchronize.`);
          return res.status(409).json({ error: "Tender was updated, but its linked project could not be found." });
        }
      }
    }
    return res.status(200).json({ message: "Tender details updated.", tender });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ error: "Invalid tender ID." });
    }
    console.error("Update tender details error:", error);
    return res.status(500).json({ error: "Server error while updating tender details." });
  }
};

// Tender codes are generated server-side so two tenders can never share one.
const nextTenderCode = async () => {
  const prefix = `TND-${new Date().getFullYear()}-`;
  const pattern = new RegExp(`^${prefix}\\d+$`);

  const existing = await Tender.find({ code: { $regex: pattern } })
    .select("code")
    .lean();

  const highest = existing.reduce((max, tender) => {
    const value = Number.parseInt(String(tender.code).slice(prefix.length), 10);
    return Number.isFinite(value) ? Math.max(max, value) : max;
  }, 0);

  let sequence = highest + 1;
  let code = `${prefix}${String(sequence).padStart(3, "0")}`;

  while (await Tender.exists({ code })) {
    sequence += 1;
    code = `${prefix}${String(sequence).padStart(3, "0")}`;
  }

  return code;
};

export const createTenders = async (req, res) => {
  try {
    // Note: 'others' is removed from this destructuring so we can parse it safely below
    const { title, description, client, status, clientEnquiryNo } = req.body;

    // 1. Parse 'others' from a string back into an object
    let others = req.body.others;
    if (typeof others === "string") {
      try {
        others = JSON.parse(others);
      } catch (err) {
        return res.status(400).json({
          error: "Invalid JSON format in the 'others' field.",
        });
      }
    }

    // 2. Validate required fields (code and category are generated server-side)
    if (!title?.trim() || !client || !clientEnquiryNo?.trim()) {
      return res.status(400).json({
        error: "Required fields: title, client, clientEnquiryNo.",
      });
    }

    // 3. Validate status if provided
    const allowedStatuses = ["PENDING", "APPLIED", "PO_ISSUED", "CEO_APPROVED", "LIVE", "REJECTED"];
    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        error: `Invalid status. Allowed values: ${allowedStatuses.join(", ")}.`,
      });
    }

    // 4. Validate MongoDB ObjectIds
    if (!mongoose.isValidObjectId(client)) {
      return res.status(400).json({
        error: "Invalid client ID.",
      });
    }

    // 5. Check whether the client exists
    const existingClient = await Client.findById(client);
    if (!existingClient) {
      return res.status(404).json({
        error: "Client not found. Please select a valid client or create a client.",
      });
    }

    // 6. Derive category from the selected client; code is generated uniquely.
    const category = existingClient.type;
    const code = await nextTenderCode();

    // 6b. Parse and validate the line items attached to this tender
    // let lineItems = req.body.lineItems;
    // if (typeof lineItems === "string") {
    //   try {
    //     lineItems = JSON.parse(lineItems);
    //   } catch {
    //     return res.status(400).json({ error: "Invalid JSON format in the 'lineItems' field." });
    //   }
    // }
    // if (!Array.isArray(lineItems) || lineItems.length === 0) {
    //   return res.status(400).json({ error: "At least one line item is required." });
    // }

    // const parsedLineItems = lineItems.map((item, index) => {
    //   const name = String(item?.name ?? "").trim();
    //   const uom = String(item?.uom ?? "").trim();
    //   const quantity = Number(item?.quantity);
    //   const price = Number(item?.price);

    //   if (!name) {
    //     throw Object.assign(new Error(`Line item ${index + 1}: name is required.`), { status: 400 });
    //   }
    //   if (
    //     item?.quantity === undefined || item?.quantity === null || item?.quantity === "" ||
    //     !Number.isFinite(quantity) || quantity < 0
    //   ) {
    //     throw Object.assign(new Error(`Line item ${index + 1}: a valid non-negative quantity is required.`), { status: 400 });
    //   }
    //   if (
    //     item?.price === undefined || item?.price === null || item?.price === "" ||
    //     !Number.isFinite(price) || price < 0
    //   ) {
    //     throw Object.assign(new Error(`Line item ${index + 1}: a valid non-negative price is required.`), { status: 400 });
    //   }

    //   return {
    //     itemCode: `${code}-LI-${String(index + 1).padStart(3, "0")}`,
    //     name,
    //     uom,
    //     quantity,
    //     price,
    //   };
    // });

    let lineItems = req.body.lineItems;
    if (typeof lineItems === "string") {
      try {
        lineItems = JSON.parse(lineItems);
      } catch {
        return res.status(400).json({ error: "Invalid JSON format in the 'lineItems' field." });
      }
    }
    if (!Array.isArray(lineItems) || lineItems.length === 0) {
      return res.status(400).json({ error: "At least one line item is required." });
    }

    const seenItemCodes = new Set();
    const parsedLineItems = lineItems.map((item, index) => {
      const rawItemCode = String(item?.itemCode ?? "").trim();
      const name = String(item?.name ?? "").trim();
      const description = String(item?.description ?? "").trim();
      const hsnCode = String(item?.hsnCode ?? "").trim();
      const uom = String(item?.uom ?? "").trim();
      const quantity = Number(item?.quantity);
      const price = Number(item?.price);

      if (!name) {
        throw Object.assign(new Error(`Line item ${index + 1}: name is required.`), { status: 400 });
      }
      if (rawItemCode) {
        const normalizedCode = rawItemCode.toUpperCase();
        if (seenItemCodes.has(normalizedCode)) {
          throw Object.assign(
            new Error(`Duplicate item code "${rawItemCode}" in submitted line items.`),
            { status: 400 }
          );
        }
        seenItemCodes.add(normalizedCode);
      }
      if (
        item?.quantity === undefined || item?.quantity === null || item?.quantity === "" ||
        !Number.isFinite(quantity) || quantity < 0
      ) {
        throw Object.assign(new Error(`Line item ${index + 1}: a valid non-negative quantity is required.`), { status: 400 });
      }
      if (
        item?.price === undefined || item?.price === null || item?.price === "" ||
        !Number.isFinite(price) || price < 0
      ) {
        throw Object.assign(new Error(`Line item ${index + 1}: a valid non-negative price is required.`), { status: 400 });
      }

      return {
        itemCode: rawItemCode, // empty string falls back to savedTender.code below
        name,
        description,
        hsnCode,
        uom,
        quantity,
        price,
      };
    });

    // 7. Handle file uploads concurrently
    const tenderFiles = req.files?.tenderDocs || [];

    const [tenderDocsMetadata] = await Promise.all([
      uploadFilesToTigris(tenderFiles, `tenders/${code}/tenderDocs`),
    ]);

    // 8. Create the tender (now passing the parsed 'others' object)
    const tender = new Tender({
      code,
      title: title.trim(),
      clientEnquiryNo: clientEnquiryNo.trim(),
      category,
      description,
      client,
      tenderDocs: tenderDocsMetadata,
      status: "PENDING",
      others, 
    });

    // 9. Validate all Mongoose schema constraints before saving
    await tender.validate();

    // The unique index is the final guard against concurrent registrations.
    let savedTender;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        savedTender = await tender.save();
        break;
      } catch (saveError) {
        if (saveError.code !== 11000 || attempt === 4) throw saveError;
        tender.code = await nextTenderCode();
      }
    }

    // 10. Persist the line items and link their IDs to the tender
    let createdLineItems;
    try {
      createdLineItems = await LineItem.insertMany(
        parsedLineItems.map((item, index) => ({
          ...item,
          itemCode:
            item.itemCode ||
            `${savedTender.code}-LI-${String(index + 1).padStart(3, "0")}`,
          priceHistory: [
            {
              previousPrice: null,
              newPrice: item.price,
              source: "TENDER_CREATION",
              tender: savedTender._id,
            },
          ],
        }))
      );
    } catch (lineItemError) {
      await Tender.findByIdAndDelete(savedTender._id);
      throw lineItemError;
    }

    try {
      savedTender.lineItems = createdLineItems.map((item) => item._id);
      await savedTender.save();
    } catch (linkError) {
      await LineItem.deleteMany({
        _id: { $in: createdLineItems.map((item) => item._id) },
      });
      await Tender.findByIdAndDelete(savedTender._id);
      throw linkError;
    }

    const tenderWithLineItems = await Tender.findById(savedTender._id)
      .populate("client")
      .populate("lineItems");

    return res.status(201).json({
      message: "Tender created successfully.",
      tender: tenderWithLineItems,
    });
  } catch (error) {
    console.error("Create tender error:", error);

    if (error.status) {
      return res.status(error.status).json({ error: error.message });
    }

    // Mongoose validation errors
    if (error.name === "ValidationError") {
      return res.status(400).json({
        error: "Tender validation failed.",
        details: Object.values(error.errors).map((err) => ({
          field: err.path,
          message: err.message,
        })),
      });
    }

    // Duplicate key error (MongoDB unique index)
    if (error.code === 11000) {
      const isLineItemDup = error.message?.includes("itemCode");
      return res.status(409).json({
        error: isLineItemDup
          ? "One or more line item codes already exist."
          : "Could not generate a unique tender code. Please retry.",
      });
    }

    // Invalid ObjectId cast
    if (error.name === "CastError") {
      return res.status(400).json({
        error: `Invalid value for field: ${error.path}.`,
      });
    }

    return res.status(500).json({
      error: "Server error while creating tender.",
    });
  }
};

export const addTenderFiles = async (req, res) => {
  try {
    const { id } = req.params;
    const tenderFiles = req.files?.tenderDocs || [];
    
    if (tenderFiles.length === 0) {
      return res.status(400).json({ error: "No files provided." });
    }

    const tender = await Tender.findById(id);
    if (!tender) return res.status(404).json({ error: "Tender not found." });

    const newDocs = await uploadFilesToTigris(tenderFiles, `tenders/${tender.code}/tenderDocs`);

    const updatedTender = await Tender.findByIdAndUpdate(
      id,
      { $push: { tenderDocs: { $each: newDocs } } },
      { new: true }
    ).populate("client");

    return res.status(200).json(updatedTender);
  } catch (error) {
    res.status(500).json({ error: "Failed to add files." });
  }
};

export const deleteTenderFile = async (req, res) => {
  try {
    const { id } = req.params;
    const { fileKey } = req.body;

    if (!fileKey) return res.status(400).json({ error: "File key required." });

    // 1. Delete from Tigris S3
    await deleteFileFromTigris(fileKey);

    // 2. Remove from MongoDB array
    const updatedTender = await Tender.findByIdAndUpdate(
      id,
      { $pull: { tenderDocs: { key: fileKey } } },
      { new: true }
    ).populate("client");

    return res.status(200).json(updatedTender);
  } catch (error) {
    res.status(500).json({ error: "Failed to delete file." });
  }
};

export const getTenderFileUrl = async (req, res) => {
  try {
    const { fileKey, originalName } = req.query;
    
    if (!fileKey || !originalName) {
      return res.status(400).json({ error: "fileKey and originalName are required." });
    }

    const downloadUrl = await getDownloadUrl(fileKey, originalName);
    return res.status(200).json({ url: downloadUrl });
  } catch (error) {
    console.error("Download link error:", error);
    res.status(500).json({ error: "Failed to generate secure download link." });
  }
};

// CEO / Sales Action: Discard or Mark Bid Lost
export const rejectTender = async (req, res) => {
  try {
    const { id } = req.params;
    
    const tender = await Tender.findById(id);
    if (!tender) return res.status(404).json({ error: "Tender not found." });
    
    tender.status = "REJECTED";
    const updatedTender = await tender.save();

    return res.status(200).json({ message: "Tender discarded.", tender: updatedTender });
  } catch (error) {
    return res.status(500).json({ error: "Failed to reject tender." });
  }
};

// Sales Action: Accept the won bid -> APPLIED (PO upload & CEO submission open)
export const acceptDeal = async (req, res) => {
  try {
    const { id } = req.params;

    const tender = await Tender.findById(id);
    if (!tender) return res.status(404).json({ error: "Tender not found." });
    if (tender.status !== "PENDING") {
      return res.status(400).json({ error: "Only PENDING tenders can have their deal accepted." });
    }

    tender.status = "APPLIED";
    const updatedTender = await tender.save();

    return res.status(200).json({
      message: "Deal accepted. Upload the PO and send it to the CEO for approval.",
      tender: updatedTender,
    });
  } catch (error) {
    console.error("Accept deal error:", error);
    return res.status(500).json({ error: "Failed to accept deal." });
  }
};

// Sales Action: Record revised per-unit prices during negotiation (before LIVE only)
export const saveNegotiation = async (req, res) => {
  try {
    const { id } = req.params;
    const { updates } = req.body;

    const tender = await Tender.findById(id);
    if (!tender) return res.status(404).json({ error: "Tender not found." });
    if (tender.status === "LIVE" || tender.status === "REJECTED") {
      return res.status(409).json({ error: "Negotiation is locked once the tender is live or rejected." });
    }
    if (!Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({ error: "Provide at least one line item price update." });
    }

    const tenderLineItemIds = new Set((tender.lineItems || []).map(String));
    for (const entry of updates) {
      const newPrice = Number(entry?.newPrice);
      if (!tenderLineItemIds.has(String(entry?.lineItemId))) {
        return res.status(400).json({ error: "Line item does not belong to this tender." });
      }
      if (
        entry?.newPrice === undefined || entry?.newPrice === null || entry?.newPrice === "" ||
        !Number.isFinite(newPrice) || newPrice < 0
      ) {
        return res.status(400).json({ error: "A valid non-negative price is required." });
      }

      const lineItem = await LineItem.findById(entry.lineItemId);
      if (!lineItem) return res.status(404).json({ error: "Line item not found." });

      if (lineItem.price !== newPrice) {
        lineItem.priceHistory.push({
          previousPrice: lineItem.price,
          newPrice,
          changedAt: new Date(),
          source: "NEGOTIATION",
          tender: tender._id,
        });
        lineItem.price = newPrice;
        await lineItem.save();
      }
    }

    const updatedTender = await Tender.findById(id)
      .populate("client")
      .populate("lineItems");

    return res.status(200).json({
      message: "Negotiation prices saved.",
      tender: updatedTender,
    });
  } catch (error) {
    console.error("Save negotiation error:", error);
    if (error.name === "CastError") {
      return res.status(400).json({ error: "Invalid line item or tender ID." });
    }
    return res.status(500).json({ error: "Failed to save negotiation prices." });
  }
};

// Sales Action: Initiate the project with required docs once the CEO has approved -> LIVE
export const convertToProject = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { id } = req.params;

    const tender = await Tender.findById(id).session(session);
    if (!tender) throw new Error("Tender not found.");
    if (tender.status !== "CEO_APPROVED") {
      throw new Error("Only CEO-approved tenders can be converted to Live Projects.");
    }

    const projectFiles = req.files?.projectDocs || [];
    if (projectFiles.length === 0) {
      throw new Error("Project initiation documents are required.");
    }

    const projectDocsMetadata = await uploadFilesToTigris(
      projectFiles,
      `projects/${tender.code}/salesData`
    );

    // 1. Generate new Project record matching the ProjectSchema
    const newProject = new Project({
      projectCode: `PRJ-${tender.code}`,
      projectName: tender.title,
      clientEnquiryNo: tender.clientEnquiryNo || "",
      tender: tender._id,
      client: tender.client,
      lineItems: tender.lineItems || [],
      status: "ACTIVE",

      // Initialize the department vaults, carrying over the sales initiation docs
      salesData: { documents: projectDocsMetadata },
      operationsData: { qcDocuments: [], purchaseDocuments: [] },
      financeData: { documents: [] },

      // Preserve the tender category dynamically in the others Map
      others: { tenderCategory: tender.category }
    });

    const savedProject = await newProject.save({ session });

    // 2. Update Tender to LIVE
    tender.status = "LIVE";
    await tender.save({ session });

    await session.commitTransaction();
    session.endSession();

    await savedProject.populate("lineItems");

    return res.status(200).json({
      message: "Project initiated and Tender is now Live.",
      project: savedProject,
      tender: tender
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();

    if (error.name === "ValidationError") {
      return res.status(400).json({
        error: "Project validation failed.",
        details: error.message
      });
    }

    return res.status(400).json({ error: error.message || "Failed to convert tender to project." });
  }
};

// Sales Action: Upload PO Documents and change status to PO_ISSUED
export const markPoIssued = async (req, res) => {
  try {
    const { id } = req.params;
    
    const tender = await Tender.findById(id);
    if (!tender) return res.status(404).json({ error: "Tender not found." });
    
    // Ensure the tender was actually approved by the CEO first
    if (tender.status !== "APPLIED") {
      return res.status(400).json({ error: "Only APPLIED tenders can receive a Purchase Order." });
    }

    const poFiles = req.files?.poDocs || [];
    if (poFiles.length === 0) {
      return res.status(400).json({ error: "Purchase Order documents are required." });
    }

    // Upload the PO files to a dedicated folder in Tigris
    const poDocsMetadata = await uploadFilesToTigris(poFiles, `tenders/${tender.code}/poDocs`);

    // Update state and attach files
    tender.status = "PO_ISSUED";
    tender.poDocs.push(...poDocsMetadata);
    
    const updatedTender = await tender.save();

    return res.status(200).json({ 
      message: "PO uploaded. Tender forwarded to CEO for approval.",
      tender: updatedTender 
    });
  } catch (error) {
    console.error("Mark PO Issued error:", error);
    return res.status(500).json({ error: "Failed to upload PO and update status." });
  }
};

// --- GENERATE INLINE VIEW LINK ---
export const getTenderFileViewUrl = async (req, res) => {
  try {
    const { fileKey, originalName } = req.query;
    if (!fileKey) return res.status(400).json({ error: "fileKey is required." });

    // Generates a URL with 'inline' disposition so browsers open PDFs instead of downloading them
    const url = await getViewUrl(fileKey, originalName || "view");
    res.status(200).json({ url });
  } catch (error) {
    console.error("View link error:", error);
    res.status(500).json({ error: "Failed to generate secure view link." });
  }
};

// --- CEO Action: Approve the submitted PO package ---
export const approveTender = async (req, res) => {
  try {
    const { id } = req.params;

    const tender = await Tender.findById(id);
    if (!tender) return res.status(404).json({ error: "Tender not found." });
    if (tender.status !== "PO_ISSUED") {
      return res.status(400).json({ error: "Only PO_ISSUED tenders can be approved by the CEO." });
    }

    tender.status = "CEO_APPROVED";
    const updatedTender = await tender.save();

    return res.status(200).json({
      message: "PO package approved. Sales can now initiate the project.",
      tender: updatedTender,
    });
  } catch (error) {
    console.error("Approve tender error:", error);
    return res.status(500).json({ error: "Failed to approve tender." });
  }
};
