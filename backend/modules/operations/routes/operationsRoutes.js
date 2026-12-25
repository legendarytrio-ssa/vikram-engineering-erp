
import express from "express";
import multer from "multer";

import {
  getOperationsProjects,
  getProjectVault,

  // Purchase Order controllers
  submitPurchaseOrder,
  getPurchaseOrder,
  editPurchaseOrder,
  deletePurchaseOrderDocument,
  removePurchaseOrder,
  getPurchaseOrderDocument,

  // QC Report controllers
  uploadQCDocument,
  submitQCReport,
  getQCReport,
  editQCReport,
  deleteQCReportDocument,
  removeQCReport,
  getQCReportDocument,

  // Other document controllers
  uploadPurchaseDocument,
  getSalesDocumentUrl,
} from "../controllers/operationsController.js";

import {
  createVendor,
  getAllVendors,
  getVendorDetails,
  updateVendorTotalOrderBooked,
  updateVendorDetails,
} from "../controllers/vendorController.js";

import {
  createLineItem,
  getAllLineItems,
  getLineItemDetails,
  updateLineItem,
  deleteLineItem,
} from "../controllers/lineitemController.js";

import {
  getVendorMasterLedger,
  addVendorLedgerEntry,
  editVendorLedgerEntry,
  deleteVendorLedgerEntry,
} from "../controllers/masterLedgerController.js";

import createGeneralPurchaseBillRoutes from "./generalPurchaseBillRoutes.js";
import createGeneralPurchaseOrderRoutes from "./generalPurchaseOrderRoutes.js";
import projectPurchaseRoutes from "./projectPurchaseRoutes.js";

const router = express.Router();

// ==================================================
// MULTER CONFIGURATION
// ==================================================

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024,
  },
});

// ==================================================
// PROJECT ROUTES
// ==================================================

router.get("/projects", getOperationsProjects);

router.get("/projects/:id", getProjectVault);

// ==================================================
// PURCHASE ORDER ROUTES
// ==================================================

router.post(
  "/projects/:id/purchase-orders",
  upload.array("documents"),
  submitPurchaseOrder
);

router.get(
  "/projects/:id/purchase-orders/:poId",
  getPurchaseOrder
);

router.put(
  "/projects/:id/purchase-orders/:poId",
  upload.array("documents"),
  editPurchaseOrder
);

router.delete(
  "/projects/:id/purchase-orders/:poId/documents/:documentId",
  deletePurchaseOrderDocument
);

router.delete(
  "/projects/:id/purchase-orders/:poId",
  removePurchaseOrder
);

router.get(
  "/projects/:id/purchase-orders/:poId/documents/:documentId",
  getPurchaseOrderDocument
);

// ==================================================
// QC REPORT ROUTES
// ==================================================

router.post(
  "/projects/:id/qc-reports",
  upload.array("documents"),
  uploadQCDocument
);

router.get(
  "/projects/:id/qc-reports/:reportId",
  getQCReport
);

router.put(
  "/projects/:id/qc-reports/:reportId",
  upload.array("documents"),
  editQCReport
);

router.delete(
  "/projects/:id/qc-reports/:reportId/documents/:documentId",
  deleteQCReportDocument
);

router.delete(
  "/projects/:id/qc-reports/:reportId",
  removeQCReport
);

router.get(
  "/projects/:id/qc-reports/:reportId/documents/:documentId",
  getQCReportDocument
);

// ==================================================
// OTHER DOCUMENT ROUTES
// ==================================================

router.post(
  "/projects/:id/documents/qc",
  upload.array("documents"),
  uploadQCDocument
);

router.post(
  "/projects/:id/documents/purchase",
  upload.array("documents"),
  uploadPurchaseDocument
);

router.get(
  "/projects/:projectId/sales-documents/:documentId/url",
  getSalesDocumentUrl
);

// ==================================================
// VENDOR ROUTES
// ==================================================

router.post("/vendors", createVendor);

router.get("/vendors", getAllVendors);

router.get("/vendors/:vendorId", getVendorDetails);

router.put("/vendors/:vendorId", updateVendorDetails);

router.patch(
  "/vendors/:vendorId/total-order-booked",
  updateVendorTotalOrderBooked
);

// ==================================================
// VENDOR MASTER LEDGER ROUTES
// ==================================================

router.get(
  "/vendors/:vendorId/master-ledger",
  getVendorMasterLedger
);

router.post(
  "/vendors/:vendorId/master-ledger/entries",
  addVendorLedgerEntry
);

router.put(
  "/vendors/:vendorId/master-ledger/entries/:entryId",
  editVendorLedgerEntry
);

router.delete(
  "/vendors/:vendorId/master-ledger/entries/:entryId",
  deleteVendorLedgerEntry
);

// ==================================================
// LINE ITEM ROUTES
// ==================================================

router.post("/line-items", createLineItem);

router.get("/line-items", getAllLineItems);

router.get("/line-items/:lineItemId", getLineItemDetails);

router.put("/line-items/:lineItemId", updateLineItem);

router.delete("/line-items/:lineItemId", deleteLineItem);

// ==================================================
// GENERAL PURCHASE BILL ROUTES
// ==================================================

router.use(
  "/general-purchase-bills",
  createGeneralPurchaseBillRoutes(upload)
);


// ==================================================
// GENERAL PURCHASE ORDER ROUTES
// ==================================================

router.use(
  "/general-purchase-orders",
  createGeneralPurchaseOrderRoutes(upload)
);


// ==================================================
// PROJECT PURCHASE ORDER ROUTES
// ==================================================

router.use("/project-purchase", projectPurchaseRoutes);

export default router;
