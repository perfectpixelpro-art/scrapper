import { EmailEvent } from "../models/EmailEvent.js";
import { Lead } from "../models/Lead.js";
import { Suppression } from "../models/Suppression.js";

// Map an SES-notified address to the owner via the most recent lead/event.
async function resolveOwner(email) {
  const lead = await Lead.findOne({ email: email.toLowerCase() }).select("owner");
  return lead?.owner || null;
}

async function suppress(owner, email, reason) {
  if (!owner) return;
  await Suppression.updateOne(
    { owner, email: email.toLowerCase() },
    { $setOnInsert: { owner, email: email.toLowerCase(), reason } },
    { upsert: true }
  );
}

// POST /webhooks/ses  — Amazon SNS delivers bounce/complaint/delivery here.
// Handles the SNS subscription handshake and notification messages.
export async function sesWebhook(req, res) {
  // SNS sends application/json but sometimes text/plain; body may be a string.
  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).send("bad body");
    }
  }

  const snsType = body?.Type || req.headers["x-amz-sns-message-type"];

  // 1) Subscription handshake — confirm by visiting SubscribeURL.
  if (snsType === "SubscriptionConfirmation") {
    if (body.SubscribeURL) {
      try {
        await fetch(body.SubscribeURL);
        console.log("[ses-webhook] subscription confirmed");
      } catch (e) {
        console.error("[ses-webhook] confirm failed:", e.message);
      }
    }
    return res.status(200).send("ok");
  }

  // 2) Notification — the actual SES event is JSON inside body.Message.
  if (snsType === "Notification") {
    let msg;
    try {
      msg = JSON.parse(body.Message);
    } catch {
      return res.status(200).send("ok");
    }

    const type = msg.notificationType || msg.eventType;

    if (type === "Bounce") {
      for (const r of msg.bounce?.bouncedRecipients || []) {
        const owner = await resolveOwner(r.emailAddress);
        await EmailEvent.create({ owner, type: "bounce", meta: { email: r.emailAddress } }).catch(() => {});
        await suppress(owner, r.emailAddress, "bounce");
        await Lead.updateOne({ owner, email: r.emailAddress.toLowerCase() }, { $set: { status: "Bounced" } });
      }
    } else if (type === "Complaint") {
      for (const r of msg.complaint?.complainedRecipients || []) {
        const owner = await resolveOwner(r.emailAddress);
        await EmailEvent.create({ owner, type: "complaint", meta: { email: r.emailAddress } }).catch(() => {});
        await suppress(owner, r.emailAddress, "complaint");
        await Lead.updateOne({ owner, email: r.emailAddress.toLowerCase() }, { $set: { status: "Unsubscribed" } });
      }
    } else if (type === "Delivery") {
      for (const addr of msg.delivery?.recipients || []) {
        const owner = await resolveOwner(addr);
        await EmailEvent.create({ owner, type: "delivered", meta: { email: addr } }).catch(() => {});
      }
    }
    return res.status(200).send("ok");
  }

  return res.status(200).send("ok");
}
