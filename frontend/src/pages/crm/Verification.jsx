import { useEffect, useState } from "react";
import { api } from "../../lib/api";

// Pass = green, Unknown/Risky = yellow, Fail = red.
const CHECK_TONE = { pass: "green", fail: "red", unknown: "yellow" };

export default function Verification() {
  const [stats, setStats] = useState({ checked: 0, valid: 0, risky: 0, invalid: 0 });
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function load() {
    try {
      const [s, r] = await Promise.all([api.verifyStats(), api.verifyResults()]);
      setStats(s);
      setResults(r.items);
    } catch {
      /* ignore transient */
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 3000); // poll while jobs process
    return () => clearInterval(t);
  }, []);

  async function runBatch() {
    setBusy(true);
    setMsg("");
    try {
      const res = await api.verifyBatch();
      setMsg(
        res.queued === 0
          ? "No unverified leads to check."
          : `Queued ${res.queued} leads for verification…`
      );
      await load();
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="crm__header">
        <div>
          <h1 className="crm__title">Verification</h1>
          <p className="crm__subtitle">
            Syntax → MX lookup → SMTP handshake before any address is sent to.
          </p>
        </div>
        <div className="crm__actions">
          <button className="btn btn--primary" onClick={runBatch} disabled={busy}>
            {busy ? "Queuing…" : "Verify all unverified"}
          </button>
        </div>
      </header>

      <section className="crm__stats">
        <Stat label="Checked" value={stats.checked} />
        <Stat label="Valid" value={stats.valid} tone="green" />
        <Stat label="Risky" value={stats.risky} tone="yellow" />
        <Stat label="Invalid" value={stats.invalid} tone="red" />
      </section>

      {msg && <p className="import__hint">{msg}</p>}

      <section className="crm__table-wrap">
        <table className="crm__table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Syntax</th>
              <th>MX</th>
              <th>SMTP</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.id}>
                <td className="crm__cell-name">{r.email}</td>
                <td><Check v={r.syntax} /></td>
                <td><Check v={r.mx} /></td>
                <td><Check v={r.smtp} /></td>
                <td>
                  <span className={`tag tag--${r.result}`}>{r.result}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {results.length === 0 && (
          <div className="crm__empty">
            No verifications yet. Add leads, then “Verify all unverified”.
          </div>
        )}
      </section>
    </>
  );
}

function Check({ v }) {
  if (v === "—") return <span className="crm__cell-muted">—</span>;
  return <span className={`dot-label dot-label--${CHECK_TONE[v]}`}>{v}</span>;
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
