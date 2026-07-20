import { Lead } from "../models/Lead.js";
import { asyncHandler } from "../middleware/error.js";

// GET /api/leads?search=&tag=&status=&page=&limit=
export const listLeads = asyncHandler(async (req, res) => {
  const { search = "", tag, status } = req.query;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 25));

  const filter = { owner: req.user.id };
  if (tag && tag !== "all") filter.tag = tag;
  if (status) filter.status = status;
  if (search.trim()) {
    const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { email: rx }, { website: rx }];
  }

  const [items, total, counts] = await Promise.all([
    Lead.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Lead.countDocuments(filter),
    Lead.aggregate([
      { $match: { owner: req.user._id } },
      { $group: { _id: "$tag", n: { $sum: 1 } } },
    ]),
  ]);

  const byTag = { hot: 0, medium: 0, cold: 0 };
  counts.forEach((c) => (byTag[c._id] = c.n));

  res.json({ items, total, page, limit, counts: byTag });
});

// POST /api/leads
export const createLead = asyncHandler(async (req, res) => {
  const { name, email, phone, website, tag } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: "name and email are required" });
  }
  const lead = await Lead.create({
    owner: req.user.id,
    name,
    email,
    phone,
    website,
    tag,
    source: "manual",
  });
  res.status(201).json(lead);
});

// PATCH /api/leads/:id
export const updateLead = asyncHandler(async (req, res) => {
  const allowed = ["name", "email", "phone", "website", "tag", "status"];
  const patch = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) patch[key] = req.body[key];
  }
  const lead = await Lead.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.id },
    patch,
    { new: true, runValidators: true }
  );
  if (!lead) return res.status(404).json({ error: "Lead not found" });
  res.json(lead);
});

// DELETE /api/leads/:id
export const deleteLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
  if (!lead) return res.status(404).json({ error: "Lead not found" });
  res.json({ ok: true });
});

// POST /api/leads/import  { leads: [ { name, email, ... } ] }
// Column-mapping happens client-side; this bulk-upserts, skipping duplicates.
export const importLeads = asyncHandler(async (req, res) => {
  const rows = Array.isArray(req.body.leads) ? req.body.leads : [];
  if (!rows.length) return res.status(400).json({ error: "No leads provided" });

  const ops = rows
    .filter((r) => r.name && r.email)
    .map((r) => ({
      updateOne: {
        filter: { owner: req.user.id, email: String(r.email).toLowerCase() },
        update: {
          $setOnInsert: {
            owner: req.user.id,
            name: r.name,
            email: r.email,
            phone: r.phone || "",
            website: r.website || "",
            tag: ["hot", "medium", "cold"].includes(r.tag) ? r.tag : "cold",
            source: "import",
          },
        },
        upsert: true,
      },
    }));

  const result = await Lead.bulkWrite(ops, { ordered: false });
  res.status(201).json({
    inserted: result.upsertedCount,
    skipped: rows.length - result.upsertedCount,
  });
});
