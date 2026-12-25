import { Router } from "express";
import {
  getAllClients,
  createClient,
  getClientById,
  addClientFiles,
  deleteClientFile,
  getClientFileUrl,
  getClientTenders,
  getClientProjects,
} from "../controllers/clientController.js";

import { upload } from "../../../config/upload.js";
import { addLedgerEntry, deleteLedgerEntry, getClientDashboard, getFinancialYearSummary, updateOrderBooked } from "../controllers/masterLedgerController.js";

const router = Router();

router.get("/getAllClients", getAllClients);
router.get("/financial-summary", getFinancialYearSummary);
router.post("/createClient", upload.fields([{ name: "clientDocs", maxCount: 5 }]), createClient);
router.post("/getClientById", getClientById);

router.post("/:id/files", upload.fields([{ name: "clientDocs", maxCount: 10 }]), addClientFiles);
router.delete("/:id/files", deleteClientFile);
// Add this route
router.get("/download-file", getClientFileUrl);


router.get("/:clientId/tenders", getClientTenders);
router.get("/:clientId/projects", getClientProjects);
router.get("/:clientId/dashboard", getClientDashboard);
router.post("/:clientId/ledger/entries", addLedgerEntry);
router.patch("/:clientId/ledger/order-booked", updateOrderBooked);
router.delete("/:clientId/ledger/entries/:entryId", deleteLedgerEntry);

export default router;
