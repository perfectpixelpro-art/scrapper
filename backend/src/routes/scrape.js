import { Router } from "express";
import { config, createJob, listJobs, getJob } from "../controllers/scrapeController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/config", config);
router.get("/", listJobs);
router.post("/", createJob);
router.get("/:id", getJob);

export default router;
