import { Lead } from "../models/Lead.js";
import { VerificationResult } from "../models/VerificationResult.js";
import { queues } from "../queue/queues.js";
import { asyncHandler } from "../middleware/error.js";

// POST /api/verify  { leadId }  — verify one lead
export const verifyLead = asyncHandler(async (req, res) => {
  const { leadId } = req.body;
  const lead = await Lead.findOne({ _id: leadId, owner: req.user.id });
  if (!lead) return res.status(404).json({ error: "Lead not found" });

  const job = await queues.verify.add("verify", {
    owner: req.user.id,
    leadId: lead.id,
    email: lead.email,
  });
  res.status(202).json({ jobId: job.id, email: lead.email, state: "queued" });
});

// POST /api/verify/batch  — enqueue all of the owner's unverified leads
export const verifyBatch = asyncHandler(async (req, res) => {
  const leads = await Lead.find({
    owner: req.user.id,
    verification: "unverified",
  }).select("_id email");

  for (const l of leads) {
    await queues.verify.add("verify", { owner: req.user.id, leadId: l.id, email: l.email });
  }
  res.status(202).json({ queued: leads.length });
});

// GET /api/verify/results  — recent verification results
export const listResults = asyncHandler(async (req, res) => {
  const items = await VerificationResult.find({ owner: req.user.id })
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ items });
});

// GET /api/verify/stats  — counts by verdict
export const stats = asyncHandler(async (req, res) => {
  const rows = await VerificationResult.aggregate([
    { $match: { owner: req.user._id } },
    { $group: { _id: "$result", n: { $sum: 1 } } },
  ]);
  const out = { valid: 0, risky: 0, invalid: 0, checked: 0 };
  rows.forEach((r) => {
    out[r._id] = r.n;
    out.checked += r.n;
  });
  res.json(out);
});
