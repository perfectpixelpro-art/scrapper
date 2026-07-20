import { readTrackToken } from "../tracking/token.js";
import { EmailEvent } from "../models/EmailEvent.js";
import { Lead } from "../models/Lead.js";

// 1x1 transparent GIF.
const PIXEL = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64"
);

async function logEvent(token, type, extraMeta = {}) {
  const t = readTrackToken(token);
  if (!t) return;
  await EmailEvent.create({
    owner: t.o,
    lead: t.l || undefined,
    campaign: t.c || undefined,
    type,
    meta: extraMeta,
  });
  // Reflect first open/click on the lead status (don't downgrade later stages).
  if (t.l && (type === "open" || type === "click")) {
    const status = type === "click" ? "Clicked" : "Opened";
    await Lead.updateOne(
      { _id: t.l, status: { $in: ["New", "Sequenced", "Opened"] } },
      { $set: { status } }
    );
  }
}

// GET /t/o/:token  — open pixel
export async function trackOpen(req, res) {
  await logEvent(req.params.token, "open").catch(() => {});
  res.set("Content-Type", "image/gif");
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.send(PIXEL);
}

// GET /t/c/:token?u=<url>  — click redirect
export async function trackClick(req, res) {
  const url = req.query.u;
  await logEvent(req.params.token, "click", { url }).catch(() => {});
  if (!url || !/^https?:\/\//i.test(url)) return res.status(400).send("Bad link");
  res.redirect(302, url);
}
