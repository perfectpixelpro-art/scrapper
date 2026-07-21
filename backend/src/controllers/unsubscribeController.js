import { readTrackToken } from "../tracking/token.js";
import { Suppression } from "../models/Suppression.js";
import { Lead } from "../models/Lead.js";
import { Enrollment } from "../models/Enrollment.js";
import { EmailEvent } from "../models/EmailEvent.js";

function page(title, message) {
  return `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;
       font-family:system-ui,-apple-system,"Segoe UI",sans-serif;
       background:#0d0d0d;color:#fff;padding:24px}
  .card{max-width:440px;text-align:center;background:#121212;
        border:1px solid #2a2a2a;border-radius:16px;padding:40px 32px}
  h1{font-size:20px;margin:0 0 12px}
  p{color:#8a8a8a;font-size:14px;line-height:1.6;margin:0}
</style></head>
<body><div class="card"><h1>${title}</h1><p>${message}</p></div></body></html>`;
}

// Core action: suppress the address and stop any active sequences.
async function doUnsubscribe(token) {
  const t = readTrackToken(token);
  if (!t || !t.e) return { ok: false };

  const owner = t.o;
  const email = String(t.e).toLowerCase();

  // 1) Permanent suppression — checked before every send.
  await Suppression.updateOne(
    { owner, email },
    { $setOnInsert: { owner, email, reason: "unsubscribe" } },
    { upsert: true }
  );

  // 2) Mark the lead.
  await Lead.updateOne({ owner, email }, { $set: { status: "Unsubscribed" } });

  // 3) Stop any in-progress campaign sequences for this lead.
  if (t.l) {
    await Enrollment.updateMany(
      { owner, lead: t.l, status: "active" },
      { $set: { status: "stopped" } }
    );
  }

  // 4) Log it.
  await EmailEvent.create({
    owner,
    lead: t.l || undefined,
    campaign: t.c || undefined,
    type: "complaint",
    meta: { email, action: "unsubscribe" },
  }).catch(() => {});

  return { ok: true, email };
}

// GET /u/:token — recipient clicked the footer link.
export async function unsubscribeGet(req, res) {
  const r = await doUnsubscribe(req.params.token).catch(() => ({ ok: false }));
  res.set("Content-Type", "text/html");
  if (!r.ok) {
    return res
      .status(400)
      .send(page("Link not valid", "This unsubscribe link is invalid or has expired."));
  }
  res.send(
    page(
      "You've been unsubscribed",
      `${r.email} has been removed from our mailing list. You will not receive any further emails from us.`
    )
  );
}

// POST /u/:token — RFC 8058 one-click unsubscribe from the mail client.
export async function unsubscribePost(req, res) {
  await doUnsubscribe(req.params.token).catch(() => {});
  res.status(200).send("OK");
}
