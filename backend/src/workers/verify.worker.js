import { bootstrap } from "./bootstrap.js";
import { startWorker } from "./shared.js";
import { QUEUE_NAMES } from "../queue/queues.js";
import { Lead } from "../models/Lead.js";
import { VerificationResult } from "../models/VerificationResult.js";
import { verifyEmail } from "../verify/verifyEmail.js";

// worker:verify — consumes `verify` jobs. Runs syntax → MX → SMTP,
// stores a VerificationResult, and reflects the verdict on the lead.
//
// Job data shape: { owner, leadId, email }
async function processVerify(job) {
  const { owner, leadId, email } = job.data;
  console.log(`[verify] job ${job.id} → ${email}`);

  const checks = await verifyEmail(email);

  await VerificationResult.create({
    owner,
    lead: leadId || undefined,
    email: checks.email,
    syntax: checks.syntax,
    mx: checks.mx,
    smtp: checks.smtp,
    result: checks.result,
  });

  if (leadId) {
    await Lead.findByIdAndUpdate(leadId, { $set: { verification: checks.result } });
  }

  return checks;
}

await bootstrap();
startWorker(QUEUE_NAMES.verify, processVerify, { concurrency: 5 });
