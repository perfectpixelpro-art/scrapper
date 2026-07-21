import { useCallback, useEffect, useState } from "react";
import { api } from "../../lib/api";
import ImportModal from "./ImportModal";
import ComposeModal from "./ComposeModal";
import LeadModal from "./LeadModal";

const TAG_FILTERS = ["all", "hot", "medium", "cold"];
const EMPTY_FORM = { name: "", email: "", phone: "", website: "", tag: "cold" };

export default function Leads() {
  const [leads, setLeads] = useState([]);
  const [counts, setCounts] = useState({ hot: 0, medium: 0, cold: 0 });
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [query, setQuery] = useState("");
  const [tagFilter, setTagFilter] = useState("all");
  const [selected, setSelected] = useState(() => new Set());

  const [showAdd, setShowAdd] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [composeLead, setComposeLead] = useState(null);
  const [detailLead, setDetailLead] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await api.listLeads({
        search: query,
        tag: tagFilter,
        limit: 100,
      });
      setLeads(res.items);
      setTotal(res.total);
      setCounts(res.counts);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [query, tagFilter]);

  // Debounce search / filter changes.
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const allVisibleSelected =
    leads.length > 0 && leads.every((l) => selected.has(l.id));

  function toggleAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) leads.forEach((l) => next.delete(l.id));
      else leads.forEach((l) => next.add(l.id));
      return next;
    });
  }

  function toggleOne(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function submitLead(e) {
    e.preventDefault();
    setFormError("");
    if (!form.name.trim() || !form.email.trim()) {
      setFormError("Name and email are required.");
      return;
    }
    setSaving(true);
    try {
      await api.createLead({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        website: form.website.trim(),
        tag: form.tag,
      });
      setForm(EMPTY_FORM);
      setShowAdd(false);
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeLead(id) {
    // Optimistic: drop it, then sync.
    setLeads((prev) => prev.filter((l) => l.id !== id));
    try {
      await api.deleteLead(id);
      await load();
    } catch (err) {
      setLoadError(err.message);
      await load();
    }
  }

  return (
    <>
      <header className="crm__header">
        <div>
          <h1 className="crm__title">Leads</h1>
          <p className="crm__subtitle">
            Manage, tag and track every contact in your pipeline.
          </p>
        </div>
        <div className="crm__actions">
          <button className="btn btn--ghost" onClick={() => setShowImport(true)}>
            Import CSV
          </button>
          <button className="btn btn--primary" onClick={() => setShowAdd(true)}>
            + Add lead
          </button>
        </div>
      </header>

      <section className="crm__stats">
        <StatCard label="Total leads" value={total} />
        <StatCard label="Hot" value={counts.hot} tone="hot" />
        <StatCard label="Medium" value={counts.medium} tone="medium" />
        <StatCard label="Cold" value={counts.cold} tone="cold" />
      </section>

      <section className="crm__toolbar">
        <input
          className="crm__search"
          type="search"
          placeholder="Search by name, email or website…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="crm__filters">
          {TAG_FILTERS.map((t) => (
            <button
              key={t}
              className={"pill" + (tagFilter === t ? " pill--active" : "")}
              onClick={() => setTagFilter(t)}
            >
              {t === "all" ? "All" : t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </section>

      <section className="crm__table-wrap">
        <table className="crm__table">
          <thead>
            <tr>
              <th className="crm__col-check">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={toggleAll}
                  aria-label="Select all"
                />
              </th>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Website</th>
              <th>Tag</th>
              <th>Status</th>
              <th>Progress</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {leads.map((l) => (
              <tr
                key={l.id}
                className={
                  "crm__row-clickable" + (selected.has(l.id) ? " is-selected" : "")
                }
                onClick={() => setDetailLead(l)}
              >
                {/* Selecting must not open the detail popup. */}
                <td className="crm__col-check" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={selected.has(l.id)}
                    onChange={() => toggleOne(l.id)}
                    aria-label={`Select ${l.name}`}
                  />
                </td>
                <td className="crm__cell-name crm__cell-trunc" title={l.name}>
                  {l.name}
                </td>
                <td className="crm__cell-muted crm__cell-trunc" title={l.email}>
                  {l.email}
                </td>
                <td className="crm__cell-muted">{l.phone || "—"}</td>
                <td className="crm__cell-muted crm__cell-trunc" title={l.website}>
                  {l.website || "—"}
                </td>
                <td>
                  <span className={`tag tag--${l.tag}`}>{l.tag}</span>
                </td>
                <td className="crm__cell-muted">{l.status}</td>
                <td>
                  <div className="progress" title={`${l.sent}/${l.total} sent`}>
                    <div
                      className="progress__bar"
                      style={{
                        width: l.total ? `${(l.sent / l.total) * 100}%` : "0%",
                      }}
                    />
                  </div>
                  <span className="progress__label">
                    {l.sent}/{l.total}
                  </span>
                </td>
                {/* Row actions act on their own, not the detail popup. */}
                <td onClick={(e) => e.stopPropagation()}>
                  <div className="crm__row-actions">
                    <button
                      className="crm__row-send"
                      onClick={() => setComposeLead(l)}
                      title="Send email"
                    >
                      Send
                    </button>
                    <button
                      className="crm__row-delete"
                      onClick={() => removeLead(l.id)}
                      aria-label={`Delete ${l.name}`}
                      title="Delete"
                    >
                      ✕
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {loading && <div className="crm__empty">Loading leads…</div>}
        {!loading && loadError && (
          <div className="crm__empty crm__empty--error">{loadError}</div>
        )}
        {!loading && !loadError && leads.length === 0 && (
          <div className="crm__empty">
            No leads yet. Click “Add lead” to create your first one.
          </div>
        )}
      </section>

      <footer className="crm__footer">
        <span>
          Showing {leads.length} of {total} leads
        </span>
        {selected.size > 0 && <span>{selected.size} selected</span>}
      </footer>

      {showImport && (
        <ImportModal
          onClose={() => setShowImport(false)}
          onImported={load}
        />
      )}

      {composeLead && (
        <ComposeModal
          lead={composeLead}
          onClose={() => setComposeLead(null)}
          onSent={load}
        />
      )}

      {detailLead && (
        <LeadModal
          lead={detailLead}
          onClose={() => setDetailLead(null)}
          onSend={setComposeLead}
        />
      )}

      {showAdd && (
        <div className="modal" onMouseDown={() => setShowAdd(false)}>
          <div className="modal__card" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal__head">
              <h2 className="modal__title">Add lead</h2>
              <button className="modal__close" onClick={() => setShowAdd(false)}>
                ✕
              </button>
            </div>
            <form className="modal__form" onSubmit={submitLead}>
              <Field label="Name *" value={form.name} onChange={(v) => setForm((f) => ({ ...f, name: v }))} placeholder="Jane Doe" />
              <Field label="Email *" type="email" value={form.email} onChange={(v) => setForm((f) => ({ ...f, email: v }))} placeholder="jane@company.com" />
              <Field label="Phone" value={form.phone} onChange={(v) => setForm((f) => ({ ...f, phone: v }))} placeholder="+1 555 000 0000" />
              <Field label="Website" value={form.website} onChange={(v) => setForm((f) => ({ ...f, website: v }))} placeholder="company.com" />
              <div className="field">
                <label className="field__label">Tag</label>
                <select
                  className="field__input"
                  value={form.tag}
                  onChange={(e) => setForm((f) => ({ ...f, tag: e.target.value }))}
                >
                  <option value="hot">Hot</option>
                  <option value="medium">Medium</option>
                  <option value="cold">Cold</option>
                </select>
              </div>

              {formError && <span className="modal__error">{formError}</span>}

              <div className="modal__actions">
                <button type="button" className="btn btn--ghost" onClick={() => setShowAdd(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? "Saving…" : "Save lead"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function StatCard({ label, value, tone }) {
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

function Field({ label, value, onChange, placeholder, type = "text" }) {
  return (
    <div className="field">
      <label className="field__label">{label}</label>
      <input
        className="field__input"
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
