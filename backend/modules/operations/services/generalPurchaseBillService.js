
import GeneralPurchaseBill from "../models/GeneralPurchaseBill.js";

import {
  uploadFilesToTigris,
  getDownloadUrl,
  getViewUrl,
  deleteFileFromTigris,
} from "../../../utils/tigrisHelper.js";

// ==================================================
// CREATE GENERAL PURCHASE BILL
// ==================================================

export const createGeneralPurchaseBill = async (
  billData,
  files = []
) => {
  const bill = new GeneralPurchaseBill(billData);

  if (files.length > 0) {
    const folderPath = `generalPurchaseBills/${bill._id}`;

    const uploadedDocuments = await uploadFilesToTigris(
      files,
      folderPath
    );

    bill.docs = uploadedDocuments;
  }

  await bill.save();

  return bill;
};

// ==================================================
// GET ALL GENERAL PURCHASE BILLS
// ==================================================

export const getAllGeneralPurchaseBills = async () => {
  return await GeneralPurchaseBill.find()
    .populate("vendor", "name")
    .sort({ createdAt: -1 });
};

// ==================================================
// GET GENERAL PURCHASE BILL DETAILS
// ==================================================

export const getGeneralPurchaseBillDetails = async (billId) => {
  const bill = await GeneralPurchaseBill.findById(billId)
    .populate("vendor")
    .populate("lineItems.lineItem");

  if (!bill) {
    throw new Error("General Purchase Bill not found.");
  }

  return bill;
};

// ==================================================
// UPDATE GENERAL PURCHASE BILL
// ==================================================

export const updateGeneralPurchaseBill = async (
  billId,
  updatedData,
  files = []
) => {
  const bill = await GeneralPurchaseBill.findById(billId);

  if (!bill) {
    throw new Error("General Purchase Bill not found.");
  }

  const allowedFields = [
    "billNo",
    "vendor",
    "billDate",
    "lineItems",
    "paymentStatus",
    "remarks",
  ];

  allowedFields.forEach((field) => {
    if (updatedData[field] !== undefined) {
      bill[field] = updatedData[field];
    }
  });

  // Append newly uploaded documents.
  if (files.length > 0) {
    const folderPath = `generalPurchaseBills/${bill._id}`;

    const uploadedDocuments = await uploadFilesToTigris(
      files,
      folderPath
    );

    bill.docs.push(...uploadedDocuments);
  }

  await bill.save();

  return bill;
};

// ==================================================
// DELETE GENERAL PURCHASE BILL
// ==================================================

export const deleteGeneralPurchaseBill = async (billId) => {
  const bill = await GeneralPurchaseBill.findById(billId);

  if (!bill) {
    throw new Error("General Purchase Bill not found.");
  }

  // Delete uploaded documents from Tigris.
  if (bill.docs?.length > 0) {
    await Promise.all(
      bill.docs.map((document) =>
        deleteFileFromTigris(document.key)
      )
    );
  }

  await bill.deleteOne();

  return {
    message: "General Purchase Bill deleted successfully.",
  };
};

// ==================================================
// GET DOCUMENT URL
// ==================================================

export const getGeneralPurchaseBillDocumentUrl = async (
  billId,
  documentId,
  disposition = "inline"
) => {
  const bill = await GeneralPurchaseBill.findById(billId);

  if (!bill) {
    throw new Error("General Purchase Bill not found.");
  }

  const document = bill.docs.id(documentId);

  if (!document) {
    throw new Error("Document not found.");
  }

  const url =
    disposition === "attachment"
      ? await getDownloadUrl(document.key, document.originalName)
      : await getViewUrl(document.key, document.originalName);

  return {
    url,
    document: {
      _id: document._id,
      originalName: document.originalName,
      mimeType: document.mimeType,
      size: document.size,
    },
  };
};
