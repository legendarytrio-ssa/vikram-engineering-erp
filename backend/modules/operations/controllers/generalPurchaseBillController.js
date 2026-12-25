
import * as generalPurchaseBillService from "../services/generalPurchaseBillService.js";

// ==================================================
// HELPER: PARSE LINE ITEMS FROM FORMDATA
// ==================================================

const parseLineItems = (body) => {
  if (body.lineItems === undefined) {
    return undefined;
  }

  if (typeof body.lineItems === "string") {
    return JSON.parse(body.lineItems);
  }

  return body.lineItems;
};

// ==================================================
// CREATE GENERAL PURCHASE BILL
// ==================================================

export const createGeneralPurchaseBill = async (req, res) => {
  try {
    const billData = {
      ...req.body,
      lineItems: parseLineItems(req.body),
    };

    const bill = await generalPurchaseBillService.createGeneralPurchaseBill(
      billData,
      req.files || []
    );

    return res.status(201).json({
      success: true,
      message: "General Purchase Bill created successfully.",
      data: bill,
    });
  } catch (error) {
    console.error("Create General Purchase Bill Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A bill with this bill number already exists.",
      });
    }

    return res.status(400).json({
      success: false,
      message: error.message || "Unable to create purchase bill.",
    });
  }
};

// ==================================================
// GET ALL GENERAL PURCHASE BILLS
// ==================================================

export const getAllGeneralPurchaseBills = async (req, res) => {
  try {
    const bills =
      await generalPurchaseBillService.getAllGeneralPurchaseBills();

    return res.status(200).json({
      success: true,
      count: bills.length,
      data: bills,
    });
  } catch (error) {
    console.error("Get General Purchase Bills Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to fetch purchase bills.",
    });
  }
};

// ==================================================
// GET GENERAL PURCHASE BILL DETAILS
// ==================================================

export const getGeneralPurchaseBillDetails = async (req, res) => {
  try {
    const bill =
      await generalPurchaseBillService.getGeneralPurchaseBillDetails(
        req.params.id
      );

    return res.status(200).json({
      success: true,
      data: bill,
    });
  } catch (error) {
    console.error("Get Purchase Bill Details Error:", error);

    return res.status(
      error.message === "General Purchase Bill not found." ? 404 : 400
    ).json({
      success: false,
      message: error.message || "Unable to fetch purchase bill.",
    });
  }
};

// ==================================================
// UPDATE GENERAL PURCHASE BILL
// ==================================================

export const updateGeneralPurchaseBill = async (req, res) => {
  try {
    const updatedData = {
      ...req.body,
      ...(req.body.lineItems !== undefined && {
        lineItems: parseLineItems(req.body),
      }),
    };

    const bill =
      await generalPurchaseBillService.updateGeneralPurchaseBill(
        req.params.id,
        updatedData,
        req.files || []
      );

    return res.status(200).json({
      success: true,
      message: "General Purchase Bill updated successfully.",
      data: bill,
    });
  } catch (error) {
    console.error("Update Purchase Bill Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A bill with this bill number already exists.",
      });
    }

    return res.status(
      error.message === "General Purchase Bill not found." ? 404 : 400
    ).json({
      success: false,
      message: error.message || "Unable to update purchase bill.",
    });
  }
};

// ==================================================
// DELETE GENERAL PURCHASE BILL
// ==================================================

export const deleteGeneralPurchaseBill = async (req, res) => {
  try {
    const result =
      await generalPurchaseBillService.deleteGeneralPurchaseBill(
        req.params.id
      );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error("Delete Purchase Bill Error:", error);

    return res.status(
      error.message === "General Purchase Bill not found." ? 404 : 500
    ).json({
      success: false,
      message: error.message || "Unable to delete purchase bill.",
    });
  }
};

// ==================================================
// GET DOCUMENT URL
// ==================================================

export const getGeneralPurchaseBillDocumentUrl = async (req, res) => {
  try {
    const result =
      await generalPurchaseBillService.getGeneralPurchaseBillDocumentUrl(
        req.params.id,
        req.params.documentId,
        req.query.disposition || "inline"
      );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Get Purchase Bill Document Error:", error);

    return res.status(
      error.message === "General Purchase Bill not found." ||
      error.message === "Document not found."
        ? 404
        : 500
    ).json({
      success: false,
      message: error.message || "Unable to retrieve document.",
    });
  }
};
