import { bootstrap } from "./bootstrap.js";
import { startWorker } from "./shared.js";
import { QUEUE_NAMES, queues } from "../queue/queues.js";
import { Campaign } from "../models/Campaign.js";
import { Enrollment } from "../models/Enrollment.js";
import { EmailEvent } from "../models/EmailEvent.js";
import { Suppression } from "../models/Suppression.js";

// worker:scheduler — a repeatable tick (every minute) that progresses each
// active campaign's due enrollments, respecting a per-campaign hourly rate
// limit (~50/hr). Each lead advances independently through the steps.
async function runTick() {
  const campaigns = await Campaign.find({ status: "active" });

  for (const c of campaigns) {
    if (!c.steps.length) continue;

    // How many we've already sent this hour for this campaign.
    const since = new Date(Date.now() - 3600 * 1000);
    const sentThisHour = await EmailEvent.countDocuments({
      campaign: c._id,
      type: "sent",
      createdAt: { $gte: since },
    });
    const remaining = c.rateLimitPerHour - sentThisHour;
    if (remaining <= 0) continue;

    // Smooth pacing: at most ceil(rate/60) per minute, capped by remaining.
    const perTick = Math.max(1, Math.ceil(c.rateLimitPerHour / 60));
    const take = Math.min(perTick, remaining);

    const due = await Enrollment.find({
      campaign: c._id,
      status: "active",
      nextRunAt: { $lte: new Date() },
    })
      .sort({ nextRunAt: 1 })
      .limit(take);

    for (const en of due) {
      const step = c.steps[en.currentStep];
      if (!step) {
        en.status = "completed";
        await en.save();
        continue;
      }

      // Skip suppressed addresses — stop the enrollment.
      const suppressed = await Suppression.findOne({ owner: c.owner, email: en.email.toLowerCase() });
      if (suppressed) {
        en.status = "stopped";
        await en.save();
        continue;
      }

      // Enqueue the send for this step.
      await queues.send.add("send-email", {
        owner: String(c.owner),
        leadId: String(en.lead),
        campaignId: String(c._id),
        to: en.email,
        subject: step.subject,
        html: step.html,
      });

      // Advance the enrollment.
      const next = en.currentStep + 1;
      if (next >= c.steps.length) {
        en.status = "completed";
      } else {
        en.currentStep = next;
        en.nextRunAt = new Date(Date.now() + step.waitDays * 86400 * 1000);
      }
      await en.save();
    }

    // Mark the campaign done when nothing is left active.
    const active = await Enrollment.countDocuments({ campaign: c._id, status: "active" });
    if (active === 0) {
      c.status = "done";
      await c.save();
    }
  }
}

async function processScheduler(job) {
  if (job.name === "tick") {
    await runTick();
    return { ok: true, at: new Date().toISOString() };
  }
  return { ignored: job.name };
}

await bootstrap();

// Ensure a single repeatable tick exists (every 60s).
await queues.scheduler.add(
  "tick",
  {},
  { repeat: { every: 60000 }, jobId: "scheduler-tick" }
);

startWorker(QUEUE_NAMES.scheduler, processScheduler, { concurrency: 1 });
