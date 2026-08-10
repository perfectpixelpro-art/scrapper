import { getTransporter } from "./transporter.js";
import { injectTracking } from "../tracking/inject.js";
import { makeTrackToken, trackingBase } from "../tracking/token.js";

// Signed, self-contained unsubscribe URL → GET/POST /u/:token on this API.
// The token carries owner + lead + campaign + the recipient address so the
// endpoint can suppress it without any lookup.
function unsubscribeUrlFor({ owner, leadId, campaignId, to }) {
  const token = makeTrackToken({
    o: String(owner),
    l: leadId ? String(leadId) : "",
    c: campaignId ? String(campaignId) : "",
    e: String(to).toLowerCase(),
  });
  return `${trackingBase()}/u/${token}`;
}

// CAN-SPAM requires every commercial email to identify the sender and
// include a valid physical postal address, alongside a working opt-out.
function complianceFooter(url) {
  const name = process.env.COMPANY_NAME || "";
  const address = process.env.COMPANY_ADDRESS || "";

  if (!name || !address) {
    console.warn(
      "[mail] COMPANY_NAME / COMPANY_ADDRESS not set — emails are missing the " +
        "physical address required by CAN-SPAM."
    );
  }

  const identity = [
    name ? `<strong style="color:#666">${name}</strong>` : "",
    address,
  ]
    .filter(Boolean)
    .join("<br/>");

  return `
    <hr style="border:none;border-top:1px solid #eee;margin:24px 0" />
    <p style="font-size:12px;color:#888;line-height:1.6">
      ${identity}
    </p>
    <p style="font-size:12px;color:#888">
      You received this email because we believe our services may be relevant to your business.
      <a href="${url}" style="color:#888">Unsubscribe</a>.
    </p>`;
}

// Low-level send. Returns { messageId }.
// ctx (optional): { owner, leadId, campaignId } enables open/click tracking.
export async function sendEmail({ to, subject, html, leadId, owner, campaignId }) {
  const from = process.env.MAIL_FROM;
  if (!from) throw new Error("MAIL_FROM is not set");

  // Track first, so the unsubscribe link is NOT rewritten through the
  // click-redirect (it must stay a direct, one-click URL).
  let body = owner ? injectTracking(html, { owner, leadId, campaignId }) : html;

  const headers = {};
  if (owner) {
    const url = unsubscribeUrlFor({ owner, leadId, campaignId, to });
    body += complianceFooter(url);
    headers["List-Unsubscribe"] = `<${url}>`;
    headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
  }

  // Recipients reply here instead of the (unmonitored) From address.
  const replyTo = process.env.REPLY_TO;

  const info = await getTransporter().sendMail({
    from,
    ...(replyTo ? { replyTo } : {}),
    to,
    subject,
    html: body,
    headers,
  });

  return { messageId: info.messageId };
}
