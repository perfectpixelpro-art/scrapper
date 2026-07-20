import { Worker } from "bullmq";
import { createRedis } from "../queue/connection.js";

// Standard worker factory: consistent connection, logging, and lifecycle
// handling for every PM2 worker process. Each worker gets its OWN Redis
// connection (BullMQ requirement).
export function startWorker(name, processor, { concurrency = 5 } = {}) {
  const connection = createRedis();

  const worker = new Worker(name, processor, { connection, concurrency });

  worker.on("ready", () => console.log(`[worker:${name}] ready (concurrency ${concurrency})`));
  worker.on("active", (job) => console.log(`[worker:${name}] active job ${job.id}`));
  worker.on("completed", (job) => console.log(`[worker:${name}] completed job ${job.id}`));
  worker.on("failed", (job, err) =>
    console.error(`[worker:${name}] failed job ${job?.id} (attempt ${job?.attemptsMade}): ${err.message}`)
  );
  worker.on("error", (err) => console.error(`[worker:${name}] error: ${err.message}`));

  // Graceful shutdown so PM2 restarts don't drop in-flight jobs.
  const shutdown = async () => {
    console.log(`[worker:${name}] shutting down…`);
    await worker.close();
    await connection.quit();
    process.exit(0);
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);

  return worker;
}
