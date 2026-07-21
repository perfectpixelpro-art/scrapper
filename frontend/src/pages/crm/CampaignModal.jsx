import { useState } from "react";
import { api } from "../../lib/api";

const EMPTY_STEP = { subject: "", html: "", waitDays: 2 };

// Create a campaign: name, target audience, and a sequence of steps.
export default function CampaignModal({ onClose, onSaved }) {
  const [name, setName] = useState("");
  const [targetTag, setTargetTag] = useState("all");
  const [rate, setRate] = useState(50);
  const [steps, setSteps] = useState([{ ...EMPTY_STEP, waitDays: 0 }]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function setStep(i, patch) {
    setSteps((s) => s.map((st, idx) => (idx === i ? { ...st, ...patch } : st)));
  }
  function addStep() {
    setSteps((s) => [...s, { ...EMPTY_STEP }]);
  }
  function removeStep(i) {
    setSteps((s) => s.filter((_, idx) => idx !== i));
  }

  async function save(e) {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Campaign name is required.");
    if (!steps.length || steps.some((s) => !s.subject.trim())) {
      return setError("Every step needs a subject.");
    }
    setBusy(true);
    try {
      await api.createCampaign({
        name: name.trim(),
        targetTag,
        rateLimitPerHour: rate,
        steps: steps.map((s) => ({
          subject: s.subject.trim(),
          html: s.html.trim() ? `<p>${s.html.trim().replace(/\n/g, "<br/>")}</p>` : "",
          waitDays: Number(s.waitDays) || 0,
        })),
      });
      onSaved?.();
      onClose();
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
          <h2 className="modal__title">New campaign</h2>
          <button className="modal__close" onClick={onClose}>✕</button>
        </div>

        <form className="modal__form" onSubmit={save}>
          <div className="form-grid">
            <div className="field">
              <label className="field__label">Name</label>
              <input className="field__input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Q3 Agency Outreach" />
            </div>
            <div className="field">
              <label className="field__label">Audience</label>
              <select className="field__input" value={targetTag} onChange={(e) => setTargetTag(e.target.value)}>
                <option value="all">All leads</option>
                <option value="hot">Hot only</option>
                <option value="medium">Medium only</option>
                <option value="cold">Cold only</option>
              </select>
            </div>
            <div className="field">
              <label className="field__label">Rate (emails / hour)</label>
              <input className="field__input" type="number" value={rate} onChange={(e) => setRate(e.target.value)} />
            </div>
          </div>

          <p className="import__hint">
            Personalize with tags:{" "}
            <code>{"{{firstName}}"}</code> <code>{"{{name}}"}</code>{" "}
            <code>{"{{company}}"}</code> <code>{"{{website}}"}</code> — they're
            replaced per lead when the email sends.
          </p>

          <div className="steps">
            {steps.map((s, i) => (
              <div className="step" key={i}>
                <div className="step__head">
                  <span className="step__badge">Step {i + 1}</span>
                  {steps.length > 1 && (
                    <button type="button" className="crm__row-delete" onClick={() => removeStep(i)}>✕</button>
                  )}
                </div>
                <div className="field">
                  <label className="field__label">Subject</label>
                  <input className="field__input" value={s.subject} onChange={(e) => setStep(i, { subject: e.target.value })} placeholder="Quick question" />
                </div>
                <div className="field">
                  <label className="field__label">Message</label>
                  <textarea className="field__input compose__body" rows={4} value={s.html} onChange={(e) => setStep(i, { html: e.target.value })} placeholder="Hi {{name}}, …" />
                </div>
                {i > 0 && (
                  <div className="field">
                    <label className="field__label">Wait before this step (days)</label>
                    <input className="field__input" type="number" min="0" value={s.waitDays} onChange={(e) => setStep(i, { waitDays: e.target.value })} />
                  </div>
                )}
              </div>
            ))}
            <button type="button" className="btn btn--ghost" onClick={addStep}>+ Add step</button>
          </div>

          {error && <span className="modal__error">{error}</span>}

          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? "Saving…" : "Save campaign"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
