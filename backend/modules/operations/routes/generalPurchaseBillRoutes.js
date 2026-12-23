
import express from "express";

import {
  createGeneralPurchaseBill,
  getAllGeneralPurchaseBills,
  getGeneralPurchaseBillDetails,
  updateGeneralPurchaseBill,
  deleteGeneralPurchaseBill,
  getGeneralPurchaseBillDocumentUrl,
} from "../controllers/generalPurchaseBillController.js";

// ==================================================
// GENERAL PURCHASE BILL ROUTES
// ==================================================

export default function createGeneralPurchaseBillRoutes(upload) {
  const router = express.Router();

  // CREATE BILL + UPLOAD DOCUMENTS
  router.post(
    "/",
    upload.array("documents"),
    createGeneralPurchaseBill
  );

  // GET ALL BILLS
  router.get(
    "/",
    getAllGeneralPurchaseBills
  );

  // GET DOCUMENT URL
  router.get(
    "/:id/documents/:documentId",
    getGeneralPurchaseBillDocumentUrl
  );

  // GET BILL DETAILS
  router.get(
    "/:id",
    getGeneralPurchaseBillDetails
  );

  // UPDATE BILL + APPEND DOCUMENTS
  router.put(
    "/:id",
    upload.array("documents"),
    updateGeneralPurchaseBill
  );

  // DELETE BILL
  router.delete(
    "/:id",
    deleteGeneralPurchaseBill
  );

  return router;
}
