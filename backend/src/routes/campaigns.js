import { Router } from "express";
import {
  listCampaigns,
  createCampaign,
  updateCampaign,
  launchCampaign,
  pauseCampaign,
  deleteCampaign,
} from "../controllers/campaignController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/", listCampaigns);
router.post("/", createCampaign);
router.patch("/:id", updateCampaign);
router.post("/:id/launch", launchCampaign);
router.post("/:id/pause", pauseCampaign);
router.delete("/:id", deleteCampaign);

export default router;
