import { Router } from "express";
import { trackOpen, trackClick } from "../controllers/trackController.js";

// Public (no auth) — hit by recipients' email clients / browsers.
const router = Router();

router.get("/o/:token", trackOpen);
router.get("/c/:token", trackClick);

export default router;
