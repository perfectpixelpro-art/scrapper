import { useState } from "react";
import { api } from "../../lib/api";

// Compose + send a single email to one lead (Phase 3).
// The worker sends via Nodemailer → SES; here we just enqueue.
export default function ComposeModal({ lead, onClose, onSent }) {
  const [subject, setSubject] = useState("");
  const [html, setHtml] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!subject.trim()) {
      setError("Subject is required.");
      return;
    }
    setBusy(true);
    try {
      await api.sendToLead({
        leadId: lead.id,
        subject: subject.trim(),
        html: html.trim() ? `<p>${html.trim().replace(/\n/g, "<br/>")}</p>` : "",
      });
      setDone(true);
      onSent?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal" onMouseDown={onClose}>
      <div className="modal__card modal__card--wide" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <h2 className="modal__title">Send email</h2>
          <button className="modal__close" onClick={onClose}>
            ✕
          </button>
        </div>

        {done ? (
          <div className="import__done">
            <p className="import__done-line">Queued to {lead.email}.</p>
            <p className="import__done-line import__done-muted">
              The send worker will deliver it via SES.
            </p>
            <div className="modal__actions">
              <button className="btn btn--primary" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <form className="modal__form" onSubmit={submit}>
            <div className="field">
              <label className="field__label">To</label>
              <input className="field__input" value={lead.email} disabled />
            </div>
            <div className="field">
              <label className="field__label">Subject *</label>
              <input
                className="field__input"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Quick question about {{company}}"
              />
            </div>
            <div className="field">
              <label className="field__label">Message</label>
              <textarea
                className="field__input compose__body"
                rows={8}
                value={html}
                onChange={(e) => setHtml(e.target.value)}
                placeholder={`Hi ${lead.name.split(" ")[0]},\n\n…`}
              />
            </div>

            <p className="import__hint">
              Tags <code>{"{{firstName}}"}</code> <code>{"{{company}}"}</code>{" "}
              <code>{"{{website}}"}</code> are replaced when sending. Your
              company name, postal address and an unsubscribe link are added
              automatically.
            </p>

            {error && <span className="modal__error">{error}</span>}

            <div className="modal__actions">
              <button type="button" className="btn btn--ghost" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn--primary" disabled={busy}>
                {busy ? "Queuing…" : "Send"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
