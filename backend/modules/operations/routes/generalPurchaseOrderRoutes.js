import express from "express";

import {
  createGeneralPurchaseOrder,
  getAllGeneralPurchaseOrders,
  getGeneralPurchaseOrderDetails,
  updateGeneralPurchaseOrder,
  deleteGeneralPurchaseOrder,
  deleteGeneralPurchaseOrderDocument,
  getGeneralPurchaseOrderDocument,
} from "../controllers/generalPurchaseOrderController.js";

export default (upload) => {
  const router = express.Router();

  // ==================================================
  // GENERAL PURCHASE ORDER ROUTES
  // ==================================================

  // Create Purchase Order
  router.post(
    "/",
    upload.array("documents"),
    createGeneralPurchaseOrder
  );

  // Fetch all Purchase Orders
  router.get(
    "/",
    getAllGeneralPurchaseOrders
  );

  // Fetch Purchase Order details
  router.get(
    "/:purchaseOrderId",
    getGeneralPurchaseOrderDetails
  );

  // Update Purchase Order + upload additional documents
  router.put(
    "/:purchaseOrderId",
    upload.array("documents"),
    updateGeneralPurchaseOrder
  );

  // Delete individual document
  router.delete(
    "/:purchaseOrderId/documents/:documentId",
    deleteGeneralPurchaseOrderDocument
  );

  // View / Download individual document
  router.get(
    "/:purchaseOrderId/documents/:documentId",
    getGeneralPurchaseOrderDocument
  );

  // Delete entire Purchase Order
  router.delete(
    "/:purchaseOrderId",
    deleteGeneralPurchaseOrder
  );

  return router;
};