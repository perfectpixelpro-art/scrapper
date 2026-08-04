import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import CampaignModal from "./CampaignModal";
import CampaignDetailModal from "./CampaignDetailModal";

const STATUS_TONE = { active: "hot", paused: "medium", draft: "cold", done: "cold" };

function pct(part, whole) {
  if (!whole) return "—";
  return `${Math.round((part / whole) * 100)}%`;
}

export default function Campaigns() {
  const [items, setItems] = useState([]);
  const [showNew, setShowNew] = useState(false);
  const [detail, setDetail] = useState(null);
  const [msg, setMsg] = useState("");

  async function load() {
    try {
      const res = await api.listCampaigns();
      setItems(res.items);
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, []);

  async function launch(id) {
    setMsg("");
    try {
      const res = await api.launchCampaign(id);
      setMsg(`Launched — enrolled ${res.enrolled} leads.`);
      await load();
    } catch (err) {
      setMsg(err.message);
    }
  }
  async function pause(id) {
    await api.pauseCampaign(id).catch(() => {});
    await load();
  }
  async function remove(id) {
    await api.deleteCampaign(id).catch(() => {});
    await load();
  }

  const activeCount = items.filter((c) => c.status === "active").length;
  const totalSent = items.reduce((n, c) => n + (c.stats?.sent || 0), 0);
  const totalOpen = items.reduce((n, c) => n + (c.stats?.open || 0), 0);
  const totalClick = items.reduce((n, c) => n + (c.stats?.click || 0), 0);

  return (
    <>
      <header className="crm__header">
        <div>
          <h1 className="crm__title">Campaigns</h1>
          <p className="crm__subtitle">
            Build sequences, enroll leads, and track open / click / bounce.
          </p>
        </div>
        <div className="crm__actions">
          <button className="btn btn--primary" onClick={() => setShowNew(true)}>
            + New campaign
          </button>
        </div>
      </header>

      <section className="crm__stats">
        <Stat label="Active" value={activeCount} tone="hot" />
        <Stat label="Emails sent" value={totalSent} />
        <Stat label="Open rate" value={pct(totalOpen, totalSent)} tone="medium" />
        <Stat label="Click rate" value={pct(totalClick, totalSent)} tone="cold" />
      </section>

      {msg && <p className="import__hint">{msg}</p>}

      <section className="cards">
        {items.map((c) => (
          <div key={c.id} className="card">
            <div
              className="card__clickable"
              onClick={() => setDetail(c)}
              title="View recipients"
            >
              <div className="card__head">
                <h3 className="card__title">{c.name}</h3>
                <span className={`tag tag--${STATUS_TONE[c.status]}`}>{c.status}</span>
              </div>
              <p className="card__meta">
                {c.steps.length}-step · audience: {c.targetTag} · {c.enrolled} enrolled
                {c.activeEnrollments ? ` (${c.activeEnrollments} active)` : ""} · {c.rateLimitPerHour}/hr
              </p>
              <div className="metrics">
                <Metric label="Sent" value={c.stats?.sent || 0} />
                <Metric label="Opened" value={pct(c.stats?.open, c.stats?.sent)} />
                <Metric label="Clicked" value={pct(c.stats?.click, c.stats?.sent)} />
                <Metric label="Bounced" value={pct(c.stats?.bounce, c.stats?.sent)} />
              </div>
            </div>
            <div className="card__actions">
              {c.status === "active" ? (
                <button className="btn btn--ghost" onClick={() => pause(c.id)}>Pause</button>
              ) : (
                <button className="btn btn--primary" onClick={() => launch(c.id)}>
                  {c.status === "paused" ? "Resume" : "Launch"}
                </button>
              )}
              <button className="btn btn--ghost" onClick={() => remove(c.id)}>Delete</button>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="crm__empty">No campaigns yet. Create your first sequence.</div>
        )}
      </section>

      {showNew && (
        <CampaignModal onClose={() => setShowNew(false)} onSaved={load} />
      )}

      {detail && (
        <CampaignDetailModal campaign={detail} onClose={() => setDetail(null)} />
      )}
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
