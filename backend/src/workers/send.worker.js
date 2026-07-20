import { bootstrap } from "./bootstrap.js";
import { startWorker } from "./shared.js";
import { QUEUE_NAMES } from "../queue/queues.js";
import { Lead } from "../models/Lead.js";
import { EmailEvent } from "../models/EmailEvent.js";
import { sendEmail } from "../mail/send.js";

// worker:send — consumes `send` jobs and sends via Nodemailer → Amazon SES.
//
// Job data shape: { owner, leadId, to, subject, html }
async function processSend(job) {
  const { owner, leadId, to, subject, html } = job.data;
  console.log(`[send] job ${job.id} → ${to} · "${subject}"`);

  if (!to || !subject) throw new Error("send job requires `to` and `subject`");

  // Real SES send. A throw here triggers BullMQ retry/backoff.
  const { messageId } = await sendEmail({ to, subject, html, leadId });

  // Log the `sent` event (Phase 4 will add delivered/open/click/bounce).
  await EmailEvent.create({
    owner,
    lead: leadId || undefined,
    type: "sent",
    subject,
    messageId,
  });

  // Advance per-lead send progress.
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
