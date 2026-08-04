import { Router } from "express";
import { login, me } from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// Public signup is disabled — accounts are created from the terminal via
// `node src/utils/createUser.js`. Only login + session check are exposed.
router.post("/login", login);
router.get("/me", requireAuth, me);

export default router;
