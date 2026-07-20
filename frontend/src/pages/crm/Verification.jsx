// Phase 6 — Verification. UI-only until worker:verify (syntax → MX → SMTP).
const SEED_RESULTS = [
  { id: 1, email: "ava@northloop.io", syntax: "pass", mx: "pass", smtp: "pass", result: "valid" },
  { id: 2, email: "m.reid@brightforge.com", syntax: "pass", mx: "pass", smtp: "unknown", result: "risky" },
  { id: 3, email: "info@driftmarketing.co", syntax: "pass", mx: "pass", smtp: "pass", result: "valid" },
  { id: 4, email: "hello@@bad.com", syntax: "fail", mx: "—", smtp: "—", result: "invalid" },
  { id: 5, email: "sales@nomxdomain.xyz", syntax: "pass", mx: "fail", smtp: "—", result: "invalid" },
];

const CHECK_TONE = { pass: "hot", fail: "hot", unknown: "medium", "—": "cold" };
const RESULT_TONE = { valid: "hot", risky: "medium", invalid: "cold" };

export default function Verification() {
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
          <button className="btn btn--ghost">Import list</button>
          <button className="btn btn--primary">Verify batch</button>
        </div>
      </header>

      <section className="crm__stats">
        <Stat label="Checked" value="1,204" />
        <Stat label="Valid" value="931" tone="hot" />
        <Stat label="Risky" value="152" tone="medium" />
        <Stat label="Invalid" value="121" tone="cold" />
      </section>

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
            {SEED_RESULTS.map((r) => (
              <tr key={r.id}>
                <td className="crm__cell-name">{r.email}</td>
                <td><Check v={r.syntax} /></td>
                <td><Check v={r.mx} /></td>
                <td><Check v={r.smtp} /></td>
                <td>
                  <span className={`tag tag--${RESULT_TONE[r.result]}`}>{r.result}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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
