// Phase 5 — Campaigns. UI-only until `campaigns` collection + worker:scheduler.
const SEED_CAMPAIGNS = [
  { id: 1, name: "Q3 Agency Outreach", status: "active", steps: 4, leads: 128, sent: 96, opened: 41, clicked: 12, bounced: 3 },
  { id: 2, name: "Med-Spa Cold Sequence", status: "active", steps: 3, leads: 74, sent: 74, opened: 33, clicked: 9, bounced: 2 },
  { id: 3, name: "Restaurant Follow-ups", status: "paused", steps: 5, leads: 210, sent: 40, opened: 15, clicked: 4, bounced: 1 },
  { id: 4, name: "SaaS Founders — Warm", status: "draft", steps: 2, leads: 0, sent: 0, opened: 0, clicked: 0, bounced: 0 },
];

const STATUS_TONE = { active: "hot", paused: "medium", draft: "cold" };

function rate(part, whole) {
  if (!whole) return "—";
  return `${Math.round((part / whole) * 100)}%`;
}

export default function Campaigns() {
  return (
    <>
      <header className="crm__header">
        <div>
          <h1 className="crm__title">Campaigns</h1>
          <p className="crm__subtitle">
            Build sequences, personalize steps and track open / click / bounce.
          </p>
        </div>
        <div className="crm__actions">
          <button className="btn btn--primary">+ New campaign</button>
        </div>
      </header>

      <section className="crm__stats">
        <Stat label="Active" value="2" tone="hot" />
        <Stat label="Emails sent" value="210" />
        <Stat label="Avg. open rate" value="42%" tone="medium" />
        <Stat label="Avg. click rate" value="12%" tone="cold" />
      </section>

      <section className="cards">
        {SEED_CAMPAIGNS.map((c) => (
          <div key={c.id} className="card">
            <div className="card__head">
              <h3 className="card__title">{c.name}</h3>
              <span className={`tag tag--${STATUS_TONE[c.status]}`}>{c.status}</span>
            </div>
            <p className="card__meta">
              {c.steps}-step sequence · {c.leads} leads · rate-limited ~50/hr
            </p>
            <div className="metrics">
              <Metric label="Sent" value={c.sent} />
              <Metric label="Opened" value={rate(c.opened, c.sent)} />
              <Metric label="Clicked" value={rate(c.clicked, c.sent)} />
              <Metric label="Bounced" value={rate(c.bounced, c.sent)} />
            </div>
            <div className="card__actions">
              <button className="btn btn--ghost">Edit</button>
              <button className="btn btn--ghost">Report</button>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}

function Stat({ label, value, tone }) {
  return (
    <div className="stat">
      <span className={"stat__dot" + (tone ? ` stat__dot--${tone}` : "")} />
      <div>
        <div className="stat__value">{value}</div>
        <div className="stat__label">{label}</div>
      </div>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="metric">
      <div className="metric__value">{value}</div>
      <div className="metric__label">{label}</div>
    </div>
  );
}
