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

const SOURCE_LABEL = {
  manual: "Added manually",
  import: "CSV import",
  scrape: "Scraper",
};

function formatWhen(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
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

export default function LeadModal({ lead, onClose, onSend }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Close on Escape, like the rest of the app's dismissible surfaces.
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

  const counts = events.reduce((acc, e) => {
    acc[e.type] = (acc[e.type] || 0) + 1;
    return acc;
  }, {});

  const websiteHref = lead.website
    ? lead.website.startsWith("http")
      ? lead.website
      : `https://${lead.website}`
    : "";

  return (
    <div className="modal" onMouseDown={onClose}>
      <div
        className="modal__card modal__card--wide"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal__head">
          <div className="lead__head">
            <h2 className="modal__title">{lead.name}</h2>
            <div className="lead__badges">
              <span className={`tag tag--${lead.tag}`}>{lead.tag}</span>
              <span className="lead__status">{lead.status}</span>
            </div>
          </div>
          <button className="modal__close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {/* ---- Contact details ---- */}
        <dl className="lead__grid">
          <Row label="Email">
            <a className="lead__link" href={`mailto:${lead.email}`}>
              {lead.email}
            </a>
          </Row>
          <Row label="Phone">{lead.phone || "—"}</Row>
          <Row label="Website">
            {lead.website ? (
              <a
                className="lead__link"
                href={websiteHref}
                target="_blank"
                rel="noreferrer noopener"
              >
                {lead.website}
              </a>
            ) : (
              "—"
            )}
          </Row>
          <Row label="Email verification">
            {lead.verification && lead.verification !== "unverified" ? (
              <span className={`tag tag--${lead.verification}`}>
                {lead.verification}
              </span>
            ) : (
              <span className="lead__muted">Not verified yet</span>
            )}
          </Row>
          <Row label="Source">{SOURCE_LABEL[lead.source] || lead.source}</Row>
          <Row label="Emails sent">
            {lead.total ? `${lead.sent} of ${lead.total}` : `${lead.sent || 0}`}
          </Row>
          <Row label="Added">{formatWhen(lead.createdAt)}</Row>
          <Row label="Last updated">{formatWhen(lead.updatedAt)}</Row>
        </dl>

        {/* ---- Engagement ---- */}
        <div className="lead__section-title">Engagement</div>
        <div className="timeline__summary">
          <Metric label="Sent" value={counts.sent || 0} />
          <Metric label="Opened" value={counts.open || 0} tone="success" />
          <Metric label="Clicked" value={counts.click || 0} tone="success" />
          <Metric label="Bounced" value={counts.bounce || 0} tone="danger" />
        </div>

        {/* ---- Activity ---- */}
        <div className="lead__section-title">Activity</div>

        {loading && <div className="crm__empty">Loading activity…</div>}
        {!loading && error && (
          <div className="crm__empty crm__empty--error">{error}</div>
        )}
        {!loading && !error && events.length === 0 && (
          <div className="crm__empty">
            No activity yet. Once you email this lead, every send, open and click
            shows up here.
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

        <div className="modal__actions">
          <button className="btn btn--ghost" onClick={onClose}>
            Close
          </button>
          <button
            className="btn btn--primary"
            onClick={() => {
              onClose();
              onSend(lead);
            }}
          >
            Send email
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div className="lead__row">
      <dt className="lead__label">{label}</dt>
      <dd className="lead__value">{children}</dd>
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
