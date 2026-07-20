import { makeTrackToken, trackingBase } from "./token.js";

// Rewrites links to go through the click-redirect endpoint and appends a
// 1x1 open-tracking pixel. ctx = { owner, leadId, campaignId }.
export function injectTracking(html, ctx) {
  const token = makeTrackToken({
    o: String(ctx.owner),
    l: ctx.leadId ? String(ctx.leadId) : "",
    c: ctx.campaignId ? String(ctx.campaignId) : "",
  });
  const base = trackingBase();

  // Wrap every http(s) link: /t/c/:token?u=<encoded original>
  let out = html.replace(
    /href="(https?:\/\/[^"]+)"/gi,
    (_m, url) => `href="${base}/t/c/${token}?u=${encodeURIComponent(url)}"`
  );

  // Append the open pixel.
  const pixel = `<img src="${base}/t/o/${token}" width="1" height="1" alt="" style="display:none" />`;
  if (/<\/body>/i.test(out)) out = out.replace(/<\/body>/i, `${pixel}</body>`);
  else out += pixel;

  return out;
}
