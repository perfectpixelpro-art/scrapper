import { Router } from "express";
import { unsubscribeGet, unsubscribePost } from "../controllers/unsubscribeController.js";

// Public (no auth) — hit by recipients from the email footer link,
// or by their mail client via RFC 8058 one-click unsubscribe.
const router = Router();

router.get("/:token", unsubscribeGet);
router.post("/:token", unsubscribePost);

export default router;
