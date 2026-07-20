import { Lead } from "../models/Lead.js";
import { EmailEvent } from "../models/EmailEvent.js";
import { queues } from "../queue/queues.js";
import { asyncHandler } from "../middleware/error.js";

// POST /api/send  { leadId, subject, html }
// Enqueues a single email to one of the owner's leads (worker sends via SES).
export const sendToLead = asyncHandler(async (req, res) => {
  const { leadId, subject, html } = req.body;
  if (!leadId || !subject) {
    return res.status(400).json({ error: "leadId and subject are required" });
  }

  const lead = await Lead.findOne({ _id: leadId, owner: req.user.id });
  if (!lead) return res.status(404).json({ error: "Lead not found" });

  // Bump total so per-lead progress (sent/total) has a denominator.
  await Lead.updateOne({ _id: lead.id }, { $inc: { total: 1 } });

  const job = await queues.send.add("send-email", {
    owner: req.user.id,
    leadId: lead.id,
    to: lead.email,
    subject,
    html: html || "",
  });

  res.status(202).json({ jobId: job.id, to: lead.email, state: "queued" });
});

// GET /api/send/events?leadId=  — email event log (optionally per lead)
export const listEvents = asyncHandler(async (req, res) => {
  const filter = { owner: req.user.id };
  if (req.query.leadId) filter.lead = req.query.leadId;

  const events = await EmailEvent.find(filter).sort({ createdAt: -1 }).limit(100);
  res.json({ items: events });
});
