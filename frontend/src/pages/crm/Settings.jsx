import { useState } from "react";

// Phase 0/3 — Sending config. UI-only until SES + Nodemailer wiring.
const DNS = [
  { key: "SPF", status: "pass" },
  { key: "DKIM", status: "pass" },
  { key: "DMARC", status: "pass" },
  { key: "SES production access", status: "pending" },
];

const DNS_TONE = { pass: "hot", pending: "medium", fail: "cold" };

export default function Settings() {
  const [form, setForm] = useState({
    subdomain: "outreach.yourdomain.com",
    region: "us-east-1",
    fromName: "Your Name",
    replyTo: "hello@yourdomain.com",
    rate: "50",
    warmup: true,
  });

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function save(e) {
    e.preventDefault();
    // TODO: PUT /api/settings/sending (Phase 3 backend).
    console.log("save settings", form);
  }

  return (
    <>
      <header className="crm__header">
        <div>
          <h1 className="crm__title">Settings</h1>
          <p className="crm__subtitle">
            Sending domain, SES / SMTP credentials, rate-limit and warm-up.
          </p>
        </div>
      </header>

      <section className="panel">
        <h3 className="panel__title">Deliverability status</h3>
        <div className="dns">
          {DNS.map((d) => (
            <div key={d.key} className="dns__item">
              <span className={`dot-label dot-label--${DNS_TONE[d.status]}`}>{d.status}</span>
              <span className="dns__key">{d.key}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h3 className="panel__title">Sending configuration</h3>
        <form className="form-grid" onSubmit={save}>
          <Field label="Sending subdomain" value={form.subdomain} onChange={(v) => set("subdomain", v)} />
          <div className="field">
            <label className="field__label">AWS region</label>
            <select className="field__input" value={form.region} onChange={(e) => set("region", e.target.value)}>
              <option value="us-east-1">us-east-1</option>
              <option value="us-west-2">us-west-2</option>
              <option value="eu-west-1">eu-west-1</option>
              <option value="ap-south-1">ap-south-1</option>
            </select>
          </div>
          <Field label="From name" value={form.fromName} onChange={(v) => set("fromName", v)} />
          <Field label="Reply-to address" type="email" value={form.replyTo} onChange={(v) => set("replyTo", v)} />
          <Field label="Send rate (emails / hour)" type="number" value={form.rate} onChange={(v) => set("rate", v)} />
          <div className="field">
            <label className="field__label">Warm-up</label>
            <label className="check">
              <input type="checkbox" checked={form.warmup} onChange={(e) => set("warmup", e.target.checked)} />
              Ramp volume gradually (~50/day)
            </label>
          </div>
          <div className="form-grid__wide">
            <button type="submit" className="btn btn--primary">Save settings</button>
          </div>
        </form>
      </section>
    </>
  );
}

function Field({ label, value, onChange, type = "text" }) {
  return (
    <div className="field">
      <label className="field__label">{label}</label>
      <input className="field__input" type={type} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
