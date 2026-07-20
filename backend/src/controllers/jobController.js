import { queues, QUEUE_NAMES } from "../queue/queues.js";
import { asyncHandler } from "../middleware/error.js";

const VALID = new Set(Object.keys(QUEUE_NAMES));

function getQueue(name) {
  if (!VALID.has(name)) return null;
  return queues[name];
}

// POST /api/jobs/:queue   body = job data
// Enqueue a job onto one of: scrape | verify | send | scheduler
export const enqueue = asyncHandler(async (req, res) => {
  const queue = getQueue(req.params.queue);
  if (!queue) return res.status(400).json({ error: "Unknown queue" });

  const job = await queue.add(req.params.queue, req.body || {});
  res.status(202).json({ id: job.id, queue: req.params.queue, state: "queued" });
});

// GET /api/jobs/:queue/counts  → { waiting, active, completed, failed, delayed }
export const counts = asyncHandler(async (req, res) => {
  const queue = getQueue(req.params.queue);
  if (!queue) return res.status(400).json({ error: "Unknown queue" });

  const c = await queue.getJobCounts(
    "waiting",
    "active",
    "completed",
    "failed",
    "delayed"
  );
  res.json({ queue: req.params.queue, counts: c });
});

// GET /api/jobs/:queue/:id  → single job state + result
export const status = asyncHandler(async (req, res) => {
  const queue = getQueue(req.params.queue);
  if (!queue) return res.status(400).json({ error: "Unknown queue" });

  const job = await queue.getJob(req.params.id);
  if (!job) return res.status(404).json({ error: "Job not found" });

  res.json({
    id: job.id,
    queue: req.params.queue,
    state: await job.getState(),
    progress: job.progress,
    attemptsMade: job.attemptsMade,
    data: job.data,
    returnvalue: job.returnvalue,
    failedReason: job.failedReason,
  });
});
