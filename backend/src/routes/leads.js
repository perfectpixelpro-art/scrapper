import { Router } from "express";
import {
  listLeads,
  createLead,
  updateLead,
  deleteLead,
  importLeads,
} from "../controllers/leadController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// All lead routes require auth.
router.use(requireAuth);

router.get("/", listLeads);
router.post("/", createLead);
router.post("/import", importLeads);
router.patch("/:id", updateLead);
router.delete("/:id", deleteLead);

export default router;
