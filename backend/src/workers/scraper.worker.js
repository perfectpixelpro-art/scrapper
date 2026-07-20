import { bootstrap } from "./bootstrap.js";
import { startWorker } from "./shared.js";
import { QUEUE_NAMES } from "../queue/queues.js";

// worker:scraper — consumes `scrape` jobs. Phase 6 will implement the real
// Playwright/Puppeteer crawl + Cheerio extraction + proxy rotation.
// Kept intentionally light here; scraping is the most fragile piece and ships last.
//
// Job data shape: { target, depth, blockAssets, useProxies }
async function processScrape(job) {
  const { target, depth } = job.data;
  console.log(`[scrape] job ${job.id} → ${target} (depth ${depth})`);

  // TODO (Phase 6): launch browser, crawl homepage → contact/about,
  // extract name/email/phone/website, upsert into `leads` with source:"scrape".
  await job.updateProgress(50);
  await new Promise((r) => setTimeout(r, 500));
  await job.updateProgress(100);

  return { target, pagesCrawled: 0, leadsFound: 0, status: "simulated" };
}

await bootstrap();
startWorker(QUEUE_NAMES.scrape, processScrape, { concurrency: 2 });
