import { Router } from "express";

import clientRoutes from "./clientRoutes.js";
import tenderRoutes from "./tenderRoutes.js";
import { cancelProject, getProjects, updateProjectShortDescription } from "../controllers/projectController.js";

const router = Router();

router.use("/clients", clientRoutes);
router.use("/tenders", tenderRoutes);
router.get("/projects", getProjects);
router.patch("/projects/:id/cancel", cancelProject);
router.patch("/projects/:id/short-description", updateProjectShortDescription);

export default router;
