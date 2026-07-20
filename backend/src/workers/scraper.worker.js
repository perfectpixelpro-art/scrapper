import { bootstrap } from "./bootstrap.js";
import { startWorker } from "./shared.js";
import { QUEUE_NAMES } from "../queue/queues.js";
import { ScrapeJob } from "../models/ScrapeJob.js";
import { Lead } from "../models/Lead.js";
import { scrapeWebsite } from "../scrape/website.js";
import { searchPlaces } from "../scrape/places.js";

// Upsert a scraped lead (dedupe on owner+email). Returns 1 if inserted.
async function upsertLead(owner, { name, email, phone, website }) {
  if (!email) return 0;
  const r = await Lead.updateOne(
    { owner, email: String(email).toLowerCase() },
    {
      $setOnInsert: {
        owner,
        name: name || email.split("@")[0],
        email: String(email).toLowerCase(),
        phone: phone || "",
        website: website || "",
        tag: "cold",
        source: "scrape",
      },
    },
    { upsert: true }
  );
  return r.upsertedCount || 0;
}

// ---- type: "url" — crawl one website for emails/phones ----
async function runUrlJob(job, doc) {
  const site = await scrapeWebsite(doc.input, {
    maxPages: 4,
    onPage: async (n) => {
      await ScrapeJob.findByIdAndUpdate(doc.id, { pagesCrawled: n, progress: Math.min(90, n * 20) });
    },
  });

  let found = 0;
  const primaryEmail = site.emails[0];
  if (primaryEmail) {
    found += await upsertLead(doc.owner, {
      name: site.domain,
      email: primaryEmail,
      phone: site.phones[0] || "",
      website: site.domain,
    });
  }
  return { pagesCrawled: site.pagesCrawled, leadsFound: found };
}

// ---- type: "maps" — Places API → per-business website scrape for email ----
async function runMapsJob(job, doc) {
  const businesses = await searchPlaces(doc.input, { maxResults: doc.maxResults });
  let found = 0;
  let pages = 0;

  for (let i = 0; i < businesses.length; i++) {
    const b = businesses[i];
    let email = "";
    if (b.website) {
      try {
        const site = await scrapeWebsite(b.website, { maxPages: 3 });
        pages += site.pagesCrawled;
        email = site.emails[0] || "";
      } catch {
        /* site unreachable — keep phone-only lead below */
      }
    }
    // Insert a lead when we have an email; otherwise store the business
    // keyed by a website-derived placeholder is skipped (needs email).
    if (email) {
      found += await upsertLead(doc.owner, {
        name: b.name,
        email,
        phone: b.phone,
        website: b.website,
      });
    }
    await ScrapeJob.findByIdAndUpdate(doc.id, {
      progress: Math.round(((i + 1) / businesses.length) * 90),
      pagesCrawled: pages,
      leadsFound: found,
    });
  }
  return { pagesCrawled: pages, leadsFound: found };
}

async function processScrape(job) {
  const { scrapeJobId } = job.data;
  const doc = await ScrapeJob.findById(scrapeJobId);
  if (!doc) throw new Error(`ScrapeJob ${scrapeJobId} not found`);

  console.log(`[scrape] job ${job.id} → ${doc.type} "${doc.input}"`);
  await ScrapeJob.findByIdAndUpdate(doc.id, { status: "running", jobId: String(job.id) });

  try {
    const result = doc.type === "maps" ? await runMapsJob(job, doc) : await runUrlJob(job, doc);
    await ScrapeJob.findByIdAndUpdate(doc.id, {
      status: "done",
      progress: 100,
      pagesCrawled: result.pagesCrawled,
      leadsFound: result.leadsFound,
    });
    return result;
  } catch (err) {
    await ScrapeJob.findByIdAndUpdate(doc.id, { status: "failed", error: err.message });
    throw err;
  }
}

await bootstrap();
startWorker(QUEUE_NAMES.scrape, processScrape, { concurrency: 2 });
