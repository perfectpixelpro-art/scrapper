import * as cheerio from "cheerio";

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
// Phone matcher for free text. Requires phone-like formatting — a leading +,
// parentheses, or space/hyphen-separated groups — so bare long digit runs and
// dot-separated version strings (e.g. "1.2.1.1") are NOT captured. Clean,
// unformatted numbers still get caught via tel: links.
const PHONE_RE =
  /(?:\+\d{1,3}[\s-]?)?(?:\(\d{2,4}\)[\s-]?)?\d{2,4}(?:[\s-]\d{2,4}){1,5}/g;

// Junk we never want to treat as a real lead email.
const EMAIL_BLOCKLIST = [
  "example.com",
  "sentry.io",
  "wixpress.com",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".svg",
  ".webp",
  ".css",
  ".js",
];

function cleanEmail(raw) {
  const e = raw.trim().toLowerCase().replace(/^mailto:/, "").split("?")[0];
  if (!e.includes("@")) return null;
  if (EMAIL_BLOCKLIST.some((b) => e.includes(b))) return null;
  return e;
}

function cleanPhone(raw) {
  const count = raw.replace(/\D/g, "").length;
  if (count < 7 || count > 15) return null;
  return raw.trim().replace(/\s+/g, " ");
}

// Extract emails + phones from a page's HTML.
export function extractContacts(html) {
  const $ = cheerio.load(html);
  const emails = new Set();
  const phones = new Set();

  // mailto: / tel: links are the highest-signal source.
  $('a[href^="mailto:"]').each((_, el) => {
    const e = cleanEmail($(el).attr("href") || "");
    if (e) emails.add(e);
  });
  $('a[href^="tel:"]').each((_, el) => {
    const p = cleanPhone(($(el).attr("href") || "").replace(/^tel:/, ""));
    if (p) phones.add(p);
  });

  // Fall back to scanning visible text.
  const text = $("body").text();
  (text.match(EMAIL_RE) || []).forEach((m) => {
    const e = cleanEmail(m);
    if (e) emails.add(e);
  });
  (text.match(PHONE_RE) || []).forEach((m) => {
    const p = cleanPhone(m);
    if (p) phones.add(p);
  });

  return { emails: [...emails], phones: [...phones] };
}

// Find internal contact/about page links worth following.
export function findContactLinks(html, baseUrl) {
  const $ = cheerio.load(html);
  const wanted = /contact|about|team|support|reach|connect/i;
  const links = new Set();

  $("a[href]").each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;
    const text = $(el).text();
    if (!wanted.test(href) && !wanted.test(text)) return;
    try {
      const abs = new URL(href, baseUrl);
      if (abs.hostname === new URL(baseUrl).hostname) links.add(abs.toString());
    } catch {
      /* ignore bad href */
    }
  });

  return [...links];
}
