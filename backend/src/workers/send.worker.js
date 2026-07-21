import { bootstrap } from "./bootstrap.js";
import { startWorker } from "./shared.js";
import { QUEUE_NAMES } from "../queue/queues.js";
import { Lead } from "../models/Lead.js";
import { EmailEvent } from "../models/EmailEvent.js";
import { Suppression } from "../models/Suppression.js";
import { sendEmail } from "../mail/send.js";
import { renderTemplate, varsFromLead } from "../mail/personalize.js";

// worker:send — consumes `send` jobs and sends via Nodemailer → Amazon SES.
//
// Job data shape: { owner, leadId, to, subject, html, campaignId }
async function processSend(job) {
  const { owner, leadId, to, subject, html, campaignId } = job.data;
  console.log(`[send] job ${job.id} → ${to} · "${subject}"`);

  if (!to || !subject) throw new Error("send job requires `to` and `subject`");

  // Never send to suppressed addresses (bounce/complaint/unsubscribe).
  const suppressed = await Suppression.findOne({ owner, email: to.toLowerCase() });
  if (suppressed) {
    console.log(`[send] skipped ${to} (suppressed: ${suppressed.reason})`);
    return { skipped: true, reason: suppressed.reason };
  }

  // Personalize {{tags}} in the subject and body from the lead's data.
  const lead = leadId ? await Lead.findById(leadId) : null;
  const vars = varsFromLead(lead);
  const finalSubject = renderTemplate(subject, vars);
  const finalHtml = renderTemplate(html, vars);

  const { messageId } = await sendEmail({
    to,
    subject: finalSubject,
    html: finalHtml,
    leadId,
    owner,
    campaignId,
  });

  await EmailEvent.create({
    owner,
    lead: leadId || undefined,
    campaign: campaignId || undefined,
    type: "sent",
    subject: finalSubject,
    messageId,
  });

  if (leadId) {
    await Lead.findByIdAndUpdate(leadId, {
      $inc: { sent: 1 },
      $set: { status: "Sequenced" },
    });
  }

  return { messageId, sentAt: new Date().toISOString() };
}

await bootstrap();
startWorker(QUEUE_NAMES.send, processSend, { concurrency: 3 });
