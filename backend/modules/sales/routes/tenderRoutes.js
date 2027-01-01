import { Router } from "express";
import {
  getTenders,
  updateTenderDetails,
  createTenders,
  addTenderFiles,
  deleteTenderFile,
  getTenderFileUrl,
  acceptDeal,
  approveTender,
  rejectTender,
  convertToProject,
  markPoIssued,
  getTenderFileViewUrl,
  saveNegotiation,
} from "../controllers/tenderController.js";
import { upload } from "../../../config/upload.js";

const router = Router();

router.get("/getTenders", getTenders);
router.patch("/:id", updateTenderDetails);
router.post("/createTenders", 
    upload.fields([
    { name: "tenderDocs", maxCount: 10 },
    { name: "applicationDocs", maxCount: 10 },
  ]), createTenders);

router.post("/:id/files", upload.fields([{ name: "tenderDocs", maxCount: 10 }]), addTenderFiles);
router.delete("/:id/files", deleteTenderFile);
router.get("/download-file", getTenderFileUrl);

router.get("/view-file", getTenderFileViewUrl);

router.patch("/:id/accept-deal", acceptDeal);
router.patch("/:id/negotiation", saveNegotiation);
router.patch("/:id/approve", upload.fields([{ name: "applicationDocs", maxCount: 10 }]), approveTender);
router.patch("/:id/reject", rejectTender);
router.post("/:id/convert", upload.fields([{ name: "projectDocs", maxCount: 10 }]), convertToProject);

router.post("/:id/po-issued", upload.fields([{ name: "poDocs", maxCount: 10 }]), markPoIssued);

export default router;
