import { useEffect, useState } from "react";
import { api } from "../../lib/api";

// How each event type renders in the timeline.
const EVENT_META = {
  sent: { label: "Sent", tone: "neutral" },
  delivered: { label: "Delivered", tone: "neutral" },
  open: { label: "Opened", tone: "success" },
  click: { label: "Clicked link", tone: "success" },
  bounce: { label: "Bounced", tone: "danger" },
  complaint: { label: "Marked as spam", tone: "danger" },
  failed: { label: "Send failed", tone: "danger" },
};

function formatWhen(iso) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// Extra line under an event, when the meta carries something worth showing.
function detailFor(ev) {
  if (ev.type === "click" && ev.meta?.url) return ev.meta.url;
  if (ev.type === "bounce") return ev.meta?.reason || ev.meta?.diagnosticCode || "";
  if (ev.type === "failed") return ev.meta?.error || "";
  return "";
}

export default function ActivityModal({ lead, onClose }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.listEvents(lead.id);
        if (!cancelled) setEvents(res.items);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lead.id]);

  // Counts for the summary strip — opens/clicks are the numbers you actually want.
  const counts = events.reduce((acc, e) => {
    acc[e.type] = (acc[e.type] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="modal" onMouseDown={onClose}>
      <div
        className="modal__card modal__card--wide"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal__head">
          <div>
            <h2 className="modal__title">Activity</h2>
            <p className="timeline__lead">
              {lead.name} · {lead.email}
            </p>
          </div>
          <button className="modal__close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {!loading && !error && events.length > 0 && (
          <div className="timeline__summary">
            <Metric label="Sent" value={counts.sent || 0} />
            <Metric label="Opened" value={counts.open || 0} tone="success" />
            <Metric label="Clicked" value={counts.click || 0} tone="success" />
            <Metric label="Bounced" value={counts.bounce || 0} tone="danger" />
          </div>
        )}

        {loading && <div className="crm__empty">Loading activity…</div>}
        {!loading && error && (
          <div className="crm__empty crm__empty--error">{error}</div>
        )}
        {!loading && !error && events.length === 0 && (
          <div className="crm__empty">
            No activity yet. Once you send this lead an email, every send, open
            and click shows up here.
          </div>
        )}

        {!loading && !error && events.length > 0 && (
          <ol className="timeline">
            {events.map((ev) => {
              const meta = EVENT_META[ev.type] || { label: ev.type, tone: "neutral" };
              const detail = detailFor(ev);
              return (
                <li key={ev.id} className="timeline__item">
                  <span className={`timeline__dot timeline__dot--${meta.tone}`} />
                  <div className="timeline__body">
                    <div className="timeline__row">
                      <span className="timeline__label">{meta.label}</span>
                      <time className="timeline__time">
                        {formatWhen(ev.createdAt)}
                      </time>
                    </div>
                    {ev.subject && (
                      <div className="timeline__subject">{ev.subject}</div>
                    )}
                    {detail && <div className="timeline__detail">{detail}</div>}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}

function Metric({ label, value, tone }) {
  return (
    <div className="timeline__metric">
      <div className={"timeline__metric-value" + (tone && value > 0 ? ` timeline__metric-value--${tone}` : "")}>
        {value}
      </div>
      <div className="timeline__metric-label">{label}</div>
    </div>
  );
}
