import { Campaign } from "../models/Campaign.js";
import { Enrollment } from "../models/Enrollment.js";
import { Lead } from "../models/Lead.js";
import { EmailEvent } from "../models/EmailEvent.js";
import { Suppression } from "../models/Suppression.js";
import { asyncHandler } from "../middleware/error.js";

// Aggregate sent/open/click/bounce counts for a set of campaigns.
async function statsFor(ownerId, campaignIds) {
  const rows = await EmailEvent.aggregate([
    { $match: { owner: ownerId, campaign: { $in: campaignIds } } },
    { $group: { _id: { c: "$campaign", t: "$type" }, n: { $sum: 1 } } },
  ]);
  const map = {};
  rows.forEach((r) => {
    const id = String(r._id.c);
    map[id] = map[id] || { sent: 0, open: 0, click: 0, bounce: 0, complaint: 0, delivered: 0 };
    if (map[id][r._id.t] !== undefined) map[id][r._id.t] = r.n;
  });
  return map;
}

// GET /api/campaigns
export const listCampaigns = asyncHandler(async (req, res) => {
  const items = await Campaign.find({ owner: req.user.id }).sort({ createdAt: -1 });
  const stats = await statsFor(req.user._id, items.map((c) => c._id));
  const enroll = await Enrollment.aggregate([
    { $match: { owner: req.user._id } },
    { $group: { _id: "$campaign", total: { $sum: 1 }, active: { $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] } } } },
  ]);
  const enrollMap = {};
  enroll.forEach((e) => (enrollMap[String(e._id)] = e));

  res.json({
    items: items.map((c) => ({
      ...c.toJSON(),
      stats: stats[String(c._id)] || { sent: 0, open: 0, click: 0, bounce: 0 },
      enrolled: enrollMap[String(c._id)]?.total || 0,
      activeEnrollments: enrollMap[String(c._id)]?.active || 0,
    })),
  });
});

// POST /api/campaigns
export const createCampaign = asyncHandler(async (req, res) => {
  const { name, targetTag, steps, rateLimitPerHour } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: "name is required" });

  const campaign = await Campaign.create({
    owner: req.user.id,
    name: name.trim(),
    targetTag: ["all", "hot", "medium", "cold"].includes(targetTag) ? targetTag : "all",
    steps: Array.isArray(steps) ? steps : [],
    rateLimitPerHour: Math.min(500, Math.max(1, Number(rateLimitPerHour) || 50)),
  });
  res.status(201).json(campaign);
});

// PATCH /api/campaigns/:id  (only while draft/paused)
export const updateCampaign = asyncHandler(async (req, res) => {
  const c = await Campaign.findOne({ _id: req.params.id, owner: req.user.id });
  if (!c) return res.status(404).json({ error: "Campaign not found" });

  const { name, targetTag, steps, rateLimitPerHour } = req.body;
  if (name !== undefined) c.name = name;
  if (targetTag !== undefined) c.targetTag = targetTag;
  if (steps !== undefined) c.steps = steps;
  if (rateLimitPerHour !== undefined) c.rateLimitPerHour = Math.min(500, Math.max(1, Number(rateLimitPerHour)));
  await c.save();
  res.json(c);
});

// POST /api/campaigns/:id/launch — enroll target leads and activate.
export const launchCampaign = asyncHandler(async (req, res) => {
  const c = await Campaign.findOne({ _id: req.params.id, owner: req.user.id });
  if (!c) return res.status(404).json({ error: "Campaign not found" });
  if (!c.steps.length) return res.status(400).json({ error: "Add at least one step first" });

  const filter = { owner: req.user.id };
  if (c.targetTag !== "all") filter.tag = c.targetTag;
  const leads = await Lead.find(filter).select("_id email");

  // Don't enroll suppressed addresses.
  const suppressed = new Set(
    (await Suppression.find({ owner: req.user.id }).select("email")).map((s) => s.email)
  );

  let enrolled = 0;
  for (const l of leads) {
    if (suppressed.has(l.email.toLowerCase())) continue;
    const r = await Enrollment.updateOne(
      { campaign: c._id, lead: l._id },
      {
        $setOnInsert: {
          owner: req.user.id,
          campaign: c._id,
          lead: l._id,
          email: l.email,
          currentStep: 0,
          status: "active",
          nextRunAt: new Date(),
        },
      },
      { upsert: true }
    );
    if (r.upsertedCount) enrolled++;
  }

  c.status = "active";
  await c.save();
  res.json({ campaign: c, enrolled });
});

// POST /api/campaigns/:id/pause  (and resume via /launch again keeps enrollments)
export const pauseCampaign = asyncHandler(async (req, res) => {
  const c = await Campaign.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.id },
    { status: "paused" },
    { new: true }
  );
  if (!c) return res.status(404).json({ error: "Campaign not found" });
  res.json(c);
});

// GET /api/campaigns/:id/recipients
// Per-lead breakdown for one campaign: every enrolled lead with the timestamps
// of their sent / open / click / bounce events.
export const campaignRecipients = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findOne({ _id: req.params.id, owner: req.user.id });
  if (!campaign) return res.status(404).json({ error: "Campaign not found" });

  const enrollments = await Enrollment.find({
    owner: req.user._id,
    campaign: campaign._id,
  })
    .populate("lead", "name email")
    .sort({ createdAt: -1 })
    .lean();

  const events = await EmailEvent.find({
    owner: req.user._id,
    campaign: campaign._id,
  })
    .select("lead type createdAt meta")
    .lean();

  // Collapse events per lead → first timestamp seen for each type.
  const byLead = {};
  for (const ev of events) {
    const key = String(ev.lead);
    const slot = (byLead[key] = byLead[key] || {});
    if (!slot[ev.type]) slot[ev.type] = { at: ev.createdAt, meta: ev.meta };
  }

  const items = enrollments.map((e) => {
    const key = String(e.lead?._id || e.lead);
    const ev = byLead[key] || {};
    return {
      leadId: key,
      name: e.lead?.name || e.email,
      email: e.email,
      enrollmentStatus: e.status,
      sentAt: ev.sent?.at || null,
      openAt: ev.open?.at || null,
      clickAt: ev.click?.at || null,
      bounceAt: ev.bounce?.at || null,
      failedAt: ev.failed?.at || null,
    };
  });

  res.json({ items });
});

// DELETE /api/campaigns/:id
export const deleteCampaign = asyncHandler(async (req, res) => {
  const c = await Campaign.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
  if (!c) return res.status(404).json({ error: "Campaign not found" });
  await Enrollment.deleteMany({ campaign: c._id });
  res.json({ ok: true });
});
