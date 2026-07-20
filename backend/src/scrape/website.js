import { chromium } from "playwright";
import { getProxyConfig } from "./proxy.js";
import { extractContacts, findContactLinks } from "./extract.js";

function normalizeUrl(input) {
  let u = input.trim();
  if (!/^https?:\/\//i.test(u)) u = "https://" + u;
  return u;
}

// Crawl a single site: homepage + up to `maxPages-1` contact/about pages.
// Blocks images/CSS/fonts/media to minimise proxy bandwidth (cost driver).
export async function scrapeWebsite(input, { maxPages = 4, onPage } = {}) {
  const startUrl = normalizeUrl(input);
  const proxy = getProxyConfig();

  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });

  const context = await browser.newContext({
    ...(proxy ? { proxy } : {}),
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36",
  });

  // Block heavy assets — we only need HTML.
  await context.route("**/*", (route) => {
    const type = route.request().resourceType();
    if (["image", "stylesheet", "font", "media"].includes(type)) route.abort();
    else route.continue();
  });

  const emails = new Set();
  const phones = new Set();
  let pagesCrawled = 0;

  async function visit(url) {
    const page = await context.newPage();
    try {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
      const html = await page.content();
      pagesCrawled++;
      if (onPage) await onPage(pagesCrawled);

      const { emails: e, phones: p } = extractContacts(html);
      e.forEach((x) => emails.add(x));
      p.forEach((x) => phones.add(x));
      return html;
    } catch {
      return null;
    } finally {
      await page.close();
    }
  }

  try {
    const homeHtml = await visit(startUrl);
    if (homeHtml) {
      const links = findContactLinks(homeHtml, startUrl).slice(0, maxPages - 1);
      for (const link of links) await visit(link);
    }
  } finally {
    await context.close();
    await browser.close();
  }

  return {
    url: startUrl,
    domain: new URL(startUrl).hostname.replace(/^www\./, ""),
    emails: [...emails],
    phones: [...phones],
    pagesCrawled,
  };
}
