import IORedis from "ioredis";

// Shared Redis connection factory for BullMQ.
// BullMQ requires `maxRetriesPerRequest: null` on the connection used by workers.
export function createRedis() {
  const url = process.env.REDIS_URL || "redis://127.0.0.1:6379";
  const connection = new IORedis(url, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
  });

  connection.on("error", (err) => {
    console.error("[redis] error:", err.message);
  });

  return connection;
}
