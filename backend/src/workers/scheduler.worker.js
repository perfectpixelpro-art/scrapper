import { bootstrap } from "./bootstrap.js";
import { startWorker } from "./shared.js";
import { QUEUE_NAMES, queues } from "../queue/queues.js";

// worker:scheduler — consumes `scheduler` jobs. Phase 5 will drive campaign
// step progression (BullMQ delayed jobs, ~50/hr rate limit, independent
// per-lead steps). Here it demonstrates the pattern: a scheduler job fans
// out `send` jobs for the given leads.
//
// Job data shape: { campaignId, step, leads: [{ leadId, subject, html }] }
async function processScheduler(job) {
  const { campaignId, step, leads = [] } = job.data;
  console.log(`[scheduler] job ${job.id} → campaign ${campaignId} step ${step} (${leads.length} leads)`);

  // Enqueue a send job per lead. Real rate-limiting (~50/hr) will use
  // BullMQ's limiter / delayed jobs in Phase 5.
  for (const l of leads) {
    await queues.send.add("send-email", l);
  }

  return { enqueued: leads.length };
}

await bootstrap();
startWorker(QUEUE_NAMES.scheduler, processScheduler, { concurrency: 1 });
