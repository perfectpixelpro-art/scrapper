import dns from "dns/promises";
import net from "net";

const SYNTAX_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// From-address used in the SMTP probe (never actually sends mail).
const PROBE_FROM = process.env.VERIFY_FROM || "verify@perfectpixelpro.in";

// Look up MX hosts for a domain, sorted by priority.
async function lookupMx(domain) {
  try {
    const records = await dns.resolveMx(domain);
    if (!records.length) return [];
    return records.sort((a, b) => a.priority - b.priority).map((r) => r.exchange);
  } catch {
    return [];
  }
}

// Probe a mailbox via SMTP RCPT TO without sending. Resolves to
// "pass" (accepted), "fail" (rejected), or "unknown" (blocked/timeout/catch-all).
function smtpProbe(mxHost, email, { timeout = 8000 } = {}) {
  return new Promise((resolve) => {
    const socket = net.createConnection(25, mxHost);
    let stage = 0;
    let result = "unknown";
    let buffer = "";

    const done = (r) => {
      result = r;
      try {
        socket.write("QUIT\r\n");
      } catch {
        /* ignore */
      }
      socket.destroy();
    };

    socket.setTimeout(timeout);
    socket.on("timeout", () => {
      socket.destroy();
      resolve("unknown"); // port 25 often blocked on residential/cloud IPs
    });
    socket.on("error", () => resolve("unknown"));
    socket.on("close", () => resolve(result));

    // Advance the SMTP dialog one completed reply at a time.
    const handleReply = (code) => {
      if (stage === 0) {
        if (code !== 220) return done("unknown");
        socket.write(`HELO perfectpixelpro.in\r\n`);
        stage = 1;
      } else if (stage === 1) {
        if (code !== 250) return done("unknown");
        socket.write(`MAIL FROM:<${PROBE_FROM}>\r\n`);
        stage = 2;
      } else if (stage === 2) {
        if (code !== 250) return done("unknown");
        socket.write(`RCPT TO:<${email}>\r\n`);
        stage = 3;
      } else if (stage === 3) {
        if (code === 250 || code === 251) return done("pass");
        if (code === 550 || code === 551 || code === 552 || code === 553 || code === 554)
          return done("fail");
        return done("unknown");
      }
    };

    socket.on("data", (data) => {
      buffer += data.toString();
      let idx;
      // SMTP replies can be multi-line: "250-foo\r\n250 bar\r\n".
      // Only the final line ("NNN " with a space) completes the reply.
      while ((idx = buffer.indexOf("\r\n")) !== -1) {
        const line = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        if (/^\d{3}-/.test(line)) continue; // continuation — keep reading
        const code = parseInt(line.slice(0, 3), 10);
        if (!Number.isNaN(code)) handleReply(code);
      }
    });
  });
}

// Full pipeline: syntax → MX → SMTP. Returns detailed checks + verdict.
export async function verifyEmail(email) {
  const addr = String(email || "").trim().toLowerCase();
  const out = { email: addr, syntax: "fail", mx: "—", smtp: "—", result: "invalid" };

  if (!SYNTAX_RE.test(addr)) return out;
  out.syntax = "pass";

  const domain = addr.split("@")[1];
  const mxHosts = await lookupMx(domain);
  if (!mxHosts.length) {
    out.mx = "fail";
    out.result = "invalid";
    return out;
  }
  out.mx = "pass";

  const smtp = await smtpProbe(mxHosts[0], addr);
  out.smtp = smtp;

  if (smtp === "pass") out.result = "valid";
  else if (smtp === "fail") out.result = "invalid";
  else out.result = "risky"; // unknown: blocked port, timeout, or catch-all

  return out;
}
