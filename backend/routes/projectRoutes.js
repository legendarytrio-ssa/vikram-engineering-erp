import { Router } from "express";
import { upload } from "../config/upload.js";
import {
  getProjectFileUrl,
  getProjectFileViewUrl,
  uploadProjectFiles,
} from "../controller/projectController.js";

const router = Router();

router.post("/projects/:id/files", upload.fields([{ name: "projectDocs", maxCount: 10 }]), uploadProjectFiles);
router.get("/projects/download-file", getProjectFileUrl);
router.get("/projects/view-file", getProjectFileViewUrl);

export default router;