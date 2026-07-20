import { bootstrap } from "./bootstrap.js";
import { startWorker } from "./shared.js";
import { QUEUE_NAMES } from "../queue/queues.js";
import { Lead } from "../models/Lead.js";

// worker:verify — consumes `verify` jobs. Phase 6 will implement the real
// syntax → MX → SMTP handshake. For now it does syntax + a simulated result.
//
// Job data shape: { leadId, email }
const SYNTAX_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function processVerify(job) {
  const { leadId, email } = job.data;
  console.log(`[verify] job ${job.id} → ${email}`);

  let result = "invalid";
  if (SYNTAX_RE.test(email || "")) {
    // TODO (Phase 6): MX lookup + SMTP RCPT probe here.
    result = "valid";
  }

  if (leadId) {
    await Lead.findByIdAndUpdate(leadId, { $set: { verification: result } });
  }
  return { email, result };
}

await bootstrap();
startWorker(QUEUE_NAMES.verify, processVerify, { concurrency: 10 });
