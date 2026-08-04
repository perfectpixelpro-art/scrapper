import { useEffect, useState } from "react";
import { api } from "../../lib/api";

function fmt(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// Highest-signal status a recipient has reached, for the status pill.
function statusOf(r) {
  if (r.bounceAt) return { label: "Bounced", tone: "danger" };
  if (r.failedAt) return { label: "Failed", tone: "danger" };
  if (r.clickAt) return { label: "Clicked", tone: "success" };
  if (r.openAt) return { label: "Opened", tone: "success" };
  if (r.sentAt) return { label: "Sent", tone: "neutral" };
  return { label: "Pending", tone: "neutral" };
}

export default function CampaignDetailModal({ campaign, onClose }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.campaignRecipients(campaign.id);
        if (!cancelled) setRows(res.items);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [campaign.id]);

  const s = campaign.stats || {};

  return (
    <div className="modal" onMouseDown={onClose}>
      <div
        className="modal__card modal__card--wide"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal__head">
          <div>
            <h2 className="modal__title">{campaign.name}</h2>
            <p className="timeline__lead">
              {campaign.enrolled || rows.length} recipients · {campaign.status}
            </p>
          </div>
          <button className="modal__close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="timeline__summary">
          <Metric label="Sent" value={s.sent || 0} />
          <Metric label="Opened" value={s.open || 0} tone="success" />
          <Metric label="Clicked" value={s.click || 0} tone="success" />
          <Metric label="Bounced" value={s.bounce || 0} tone="danger" />
        </div>

        <div className="lead__section-title">Recipients</div>

        {loading && <div className="crm__empty">Loading recipients…</div>}
        {!loading && error && (
          <div className="crm__empty crm__empty--error">{error}</div>
        )}
        {!loading && !error && rows.length === 0 && (
          <div className="crm__empty">
            No recipients yet. Launch this campaign to enroll leads.
          </div>
        )}

        {!loading && !error && rows.length > 0 && (
          <div className="camp__recipients">
            <table className="crm__table">
              <thead>
                <tr>
                  <th>Lead</th>
                  <th>Status</th>
                  <th>Sent</th>
                  <th>Opened</th>
                  <th>Clicked</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const st = statusOf(r);
                  return (
                    <tr key={r.leadId}>
                      <td className="crm__cell-name crm__cell-trunc" title={r.email}>
                        {r.name}
                        <div className="camp__email">{r.email}</div>
                      </td>
                      <td>
                        <span className={`tag tag--${st.tone === "success" ? "valid" : st.tone === "danger" ? "invalid" : "cold"}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="crm__cell-muted">{fmt(r.sentAt)}</td>
                      <td className="crm__cell-muted">{fmt(r.openAt)}</td>
                      <td className="crm__cell-muted">{fmt(r.clickAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Metric({ label, value, tone }) {
  return (
    <div className="timeline__metric">
      <div
        className={
          "timeline__metric-value" +
          (tone && value > 0 ? ` timeline__metric-value--${tone}` : "")
        }
      >
        {value}
      </div>
      <div className="timeline__metric-label">{label}</div>
    </div>
  );
}
