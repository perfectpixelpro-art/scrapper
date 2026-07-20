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

// Common TLDs — used to trim garbage when page text concatenates a word onto
// an email (e.g. "...@site.comaffordable" → "...@site.com").
const KNOWN_TLDS = [
  "com", "net", "org", "io", "co", "in", "ai", "us", "uk", "ca", "au", "info",
  "biz", "me", "app", "dev", "edu", "gov", "xyz", "online", "store", "tech",
  "studio", "agency", "shop", "email", "live", "marketing", "digital", "media",
  "design", "group", "world", "site", "team", "company", "solutions",
];

function trimTld(domain) {
  const segs = domain.split(".");
  const last = segs[segs.length - 1];
  // Longest known TLD that the last segment starts with.
  let best = "";
  for (const tld of KNOWN_TLDS) {
    if (last.startsWith(tld) && tld.length > best.length) best = tld;
  }
  if (best && best.length < last.length) {
    segs[segs.length - 1] = best;
    return segs.join(".");
  }
  return domain;
}

function cleanEmail(raw) {
  let e = raw.trim().toLowerCase().replace(/^mailto:/, "").split("?")[0];
  if (!e.includes("@")) return null;
  if (EMAIL_BLOCKLIST.some((b) => e.includes(b))) return null;
  // Trim any word accidentally glued onto the TLD in page text.
  const at = e.lastIndexOf("@");
  const local = e.slice(0, at);
  const domain = trimTld(e.slice(at + 1));
  e = `${local}@${domain}`;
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
