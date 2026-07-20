import { ScrapeJob } from "../models/ScrapeJob.js";
import { queues } from "../queue/queues.js";
import { asyncHandler } from "../middleware/error.js";
import { placesEnabled } from "../scrape/places.js";
import { proxyEnabled } from "../scrape/proxy.js";

// GET /api/scrape/config — what's available (Places key / proxy) for the UI.
export const config = asyncHandler(async (req, res) => {
  res.json({ places: placesEnabled(), proxy: proxyEnabled() });
});

// POST /api/scrape  { type: "url"|"maps", input, maxResults? }
export const createJob = asyncHandler(async (req, res) => {
  const { type, input, maxResults } = req.body;
  if (!["url", "maps"].includes(type)) {
    return res.status(400).json({ error: "type must be 'url' or 'maps'" });
  }
  if (!input || !input.trim()) {
    return res.status(400).json({ error: "input is required" });
  }
  if (type === "maps" && !placesEnabled()) {
    return res.status(400).json({ error: "GOOGLE_PLACES_API_KEY is not configured" });
  }

  const doc = await ScrapeJob.create({
    owner: req.user.id,
    type,
    input: input.trim(),
    maxResults: Math.min(60, Math.max(1, Number(maxResults) || 20)),
  });

  const job = await queues.scrape.add("scrape", { scrapeJobId: doc.id });
  doc.jobId = String(job.id);
  await doc.save();

  res.status(202).json(doc);
});

// GET /api/scrape — list this owner's scrape jobs
export const listJobs = asyncHandler(async (req, res) => {
  const items = await ScrapeJob.find({ owner: req.user.id })
    .sort({ createdAt: -1 })
    .limit(50);
  res.json({ items });
});

// GET /api/scrape/:id — single job (for polling progress)
export const getJob = asyncHandler(async (req, res) => {
  const doc = await ScrapeJob.findOne({ _id: req.params.id, owner: req.user.id });
  if (!doc) return res.status(404).json({ error: "Scrape job not found" });
  res.json(doc);
});
