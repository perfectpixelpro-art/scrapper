import express from "express";
import cors from "cors";
import morgan from "morgan";

import authRoutes from "./routes/auth.js";
import leadRoutes from "./routes/leads.js";
import jobRoutes from "./routes/jobs.js";
import sendRoutes from "./routes/send.js";
import scrapeRoutes from "./routes/scrape.js";
import verifyRoutes from "./routes/verify.js";
import trackRoutes from "./routes/track.js";
import unsubscribeRoutes from "./routes/unsubscribe.js";
import campaignRoutes from "./routes/campaigns.js";
import { sesWebhook } from "./controllers/webhookController.js";
import { notFound, errorHandler } from "./middleware/error.js";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN?.split(",") || "*",
      credentials: true,
    })
  );
  app.use(express.json({ limit: "5mb" }));
  if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));

  app.get("/api/health", (req, res) => res.json({ ok: true, ts: Date.now() }));

  app.use("/api/auth", authRoutes);
  app.use("/api/leads", leadRoutes);
  app.use("/api/jobs", jobRoutes);
  app.use("/api/send", sendRoutes);
  app.use("/api/scrape", scrapeRoutes);
  app.use("/api/verify", verifyRoutes);
  app.use("/api/campaigns", campaignRoutes);

  // Public tracking (open pixel / click redirect) — no auth.
  app.use("/t", trackRoutes);
  // Public unsubscribe (footer link + RFC 8058 one-click POST) — no auth.
  app.use("/u", express.urlencoded({ extended: false }), unsubscribeRoutes);
  // SES→SNS webhook — SNS may send text/plain, so parse as text here.
  app.post("/webhooks/ses", express.text({ type: "*/*" }), sesWebhook);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
