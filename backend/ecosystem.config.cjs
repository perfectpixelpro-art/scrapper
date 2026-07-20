// PM2 process definitions — the core Phase 2 pattern:
// the Express API and each BullMQ worker run as SEPARATE processes so
// slow/fragile work (scrape, verify, send) never blocks user requests.
//
//   pm2 start ecosystem.config.cjs      # start all
//   pm2 logs                            # tail logs
//   pm2 delete ecosystem.config.cjs     # stop all
module.exports = {
  apps: [
    {
      name: "api",
      script: "src/server.js",
      instances: 1,
      autorestart: true,
      max_memory_restart: "300M",
    },
    {
      name: "worker-send",
      script: "src/workers/send.worker.js",
      autorestart: true,
      max_memory_restart: "300M",
    },
    {
      name: "worker-verify",
      script: "src/workers/verify.worker.js",
      autorestart: true,
      max_memory_restart: "300M",
    },
    {
      name: "worker-scrape",
      script: "src/workers/scraper.worker.js",
      autorestart: true,
      // Scraper drives a headless browser — give it more headroom (Phase 6).
      max_memory_restart: "1G",
    },
    {
      name: "worker-scheduler",
      script: "src/workers/scheduler.worker.js",
      autorestart: true,
      max_memory_restart: "300M",
    },
  ],
};
