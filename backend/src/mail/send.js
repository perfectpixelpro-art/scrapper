import { getTransporter } from "./transporter.js";

const APP_URL = process.env.APP_URL || "http://localhost:5173";

// Every cold-outreach email MUST carry an unsubscribe mechanism
// (CAN-SPAM + SES policy). We append a footer link and the
// List-Unsubscribe header for one-click unsubscribe in inbox clients.
function withUnsubscribe(html, leadId) {
  const url = `${APP_URL}/unsubscribe?lead=${encodeURIComponent(leadId || "")}`;
  const footer = `
    <hr style="border:none;border-top:1px solid #eee;margin:24px 0" />
    <p style="font-size:12px;color:#888">
      Don't want these emails?
      <a href="${url}" style="color:#888">Unsubscribe</a>.
    </p>`;
  return { html: `${html}${footer}`, unsubscribeUrl: url };
}

// Low-level send. Returns { messageId }.
export async function sendEmail({ to, subject, html, leadId }) {
  const from = process.env.MAIL_FROM;
  if (!from) throw new Error("MAIL_FROM is not set");

  const { html: body, unsubscribeUrl } = withUnsubscribe(html, leadId);

  const info = await getTransporter().sendMail({
    from,
    to,
    subject,
    html: body,
    headers: {
      "List-Unsubscribe": `<${unsubscribeUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  });

  return { messageId: info.messageId };
}
