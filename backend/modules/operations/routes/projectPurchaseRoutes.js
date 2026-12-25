import express from "express";
import {
  getActiveProjectsForPurchase,
} from "../controllers/projectPurchaseController.js";

const router = express.Router();

router.get(
  "/projects",
  getActiveProjectsForPurchase
);

export default router;