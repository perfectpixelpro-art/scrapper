import { Router } from "express";
import {
  verifyLead,
  verifyBatch,
  listResults,
  stats,
} from "../controllers/verifyController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.post("/", verifyLead);
router.post("/batch", verifyBatch);
router.get("/results", listResults);
router.get("/stats", stats);

export default router;
