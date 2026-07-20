import { Router } from "express";
import { sendToLead, listEvents } from "../controllers/sendController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.post("/", sendToLead);
router.get("/events", listEvents);

export default router;
