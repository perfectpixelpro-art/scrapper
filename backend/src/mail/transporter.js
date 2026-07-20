import nodemailer from "nodemailer";

// Nodemailer transport → Amazon SES over SMTP.
// Credentials come from SES → SMTP settings (see .env).
let transporter = null;

export function getTransporter() {
  if (transporter) return transporter;

  const host = process.env.SES_SMTP_HOST;
  const port = Number(process.env.SES_SMTP_PORT || 587);
  const user = process.env.SES_SMTP_USER;
  const pass = process.env.SES_SMTP_PASS;

  if (!host || !user || !pass) {
    throw new Error(
      "SES SMTP not configured — set SES_SMTP_HOST/USER/PASS in .env"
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
