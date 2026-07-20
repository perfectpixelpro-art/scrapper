import { Router } from "express";
import { enqueue, counts, status } from "../controllers/jobController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.post("/:queue", enqueue);
router.get("/:queue/counts", counts);
router.get("/:queue/:id", status);

export default router;
