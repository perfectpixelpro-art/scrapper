import nodemailer from "nodemailer";

// Nodemailer transport over generic SMTP — provider-agnostic (Brevo, Mailgun,
// SES, etc). Credentials come from the SMTP_* env vars. The legacy SES_* names
// are still read as a fallback so older .env files keep working.
let transporter = null;

export function getTransporter() {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST || process.env.SES_SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || process.env.SES_SMTP_PORT || 587);
  const user = process.env.SMTP_USER || process.env.SES_SMTP_USER;
  const pass = process.env.SMTP_PASS || process.env.SES_SMTP_PASS;

  if (!host || !user || !pass) {
    throw new Error(
      "SMTP not configured — set SMTP_HOST/USER/PASS in .env"
    );
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // 587 uses STARTTLS
    auth: { user, pass },
  });

  return transporter;
}

// Optional health check — proves the SMTP creds authenticate.
export async function verifyTransport() {
  return getTransporter().verify();
}
