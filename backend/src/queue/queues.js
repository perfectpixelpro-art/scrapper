import { Queue } from "bullmq";
import { createRedis } from "./connection.js";

// The four job types from the architecture: scraper, verify, send, scheduler.
export const QUEUE_NAMES = {
  scrape: "scrape",
  verify: "verify",
  send: "send",
  scheduler: "scheduler",
};

// Sensible defaults: retry transient failures with exponential backoff,
// and auto-clean completed/failed jobs so Redis doesn't grow forever.
export const DEFAULT_JOB_OPTS = {
  attempts: 3,
  backoff: { type: "exponential", delay: 5000 },
  removeOnComplete: { age: 24 * 3600, count: 1000 },
  removeOnFail: { age: 7 * 24 * 3600 },
};

// One shared connection for all producer-side queues.
const connection = createRedis();

function makeQueue(name) {
  return new Queue(name, { connection, defaultJobOptions: DEFAULT_JOB_OPTS });
}

export const queues = {
  scrape: makeQueue(QUEUE_NAMES.scrape),
  verify: makeQueue(QUEUE_NAMES.verify),
  send: makeQueue(QUEUE_NAMES.send),
  scheduler: makeQueue(QUEUE_NAMES.scheduler),
};

export async function closeQueues() {
  await Promise.all(Object.values(queues).map((q) => q.close()));
  await connection.quit();
}
