import { useEffect, useState } from "react";
import { api } from "../../lib/api";

const STATUS_TONE = { done: "hot", running: "medium", queued: "cold", failed: "hot" };

export default function Scraper() {
  const [mode, setMode] = useState("url"); // "url" | "maps"
  const [input, setInput] = useState("");
  const [maxResults, setMaxResults] = useState(20);
  const [cfg, setCfg] = useState({ places: false, proxy: false });
  const [jobs, setJobs] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadJobs() {
    try {
      const res = await api.listScrapes();
      setJobs(res.items);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    api.scrapeConfig().then(setCfg).catch(() => {});
    loadJobs();
    // Poll while any job is active.
    const t = setInterval(loadJobs, 3000);
    return () => clearInterval(t);
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!input.trim()) {
      setError(mode === "url" ? "Enter a website URL." : "Enter a search query.");
      return;
    }
    setBusy(true);
    try {
      await api.createScrape({ type: mode, input: input.trim(), maxResults });
      setInput("");
      await loadJobs();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const running = jobs.filter((j) => j.status === "running" || j.status === "queued").length;
  const totalFound = jobs.reduce((n, j) => n + (j.leadsFound || 0), 0);

  return (
    <>
      <header className="crm__header">
        <div>
          <h1 className="crm__title">Scraper</h1>
          <p className="crm__subtitle">
            Crawl websites for email &amp; phone, or pull businesses from Google Maps.
          </p>
        </div>
      </header>

      <section className="crm__stats">
        <Stat label="Total jobs" value={jobs.length} />
        <Stat label="Running" value={running} tone="medium" />
        <Stat label="Leads found" value={totalFound} tone="hot" />
        <Stat
          label="Proxy"
          value={cfg.proxy ? "On" : "Direct"}
          tone={cfg.proxy ? "hot" : "cold"}
        />
      </section>

      <section className="panel">
        <h3 className="panel__title">New scrape job</h3>

        <div className="crm__filters" style={{ marginBottom: "var(--space-9)" }}>
          <button
            className={"pill" + (mode === "url" ? " pill--active" : "")}
            onClick={() => setMode("url")}
          >
            Website URL
          </button>
          <button
            className={"pill" + (mode === "maps" ? " pill--active" : "")}
            onClick={() => setMode("maps")}
            disabled={!cfg.places}
            title={cfg.places ? "" : "Set GOOGLE_PLACES_API_KEY to enable"}
          >
            Google Maps{cfg.places ? "" : " (key needed)"}
          </button>
        </div>

        <form className="form-grid" onSubmit={submit}>
          <div className="field form-grid__wide">
            <label className="field__label">
              {mode === "url" ? "Website URL / domain" : "Search query"}
            </label>
            <input
              className="field__input"
              placeholder={
                mode === "url"
                  ? "https://example.com"
                  : "med spas in Austin TX"
              }
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </div>

          {mode === "maps" && (
            <div className="field">
              <label className="field__label">Max results</label>
              <select
                className="field__input"
                value={maxResults}
                onChange={(e) => setMaxResults(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={40}>40</option>
                <option value={60}>60</option>
              </select>
            </div>
          )}

          {error && (
            <span className="modal__error form-grid__wide">{error}</span>
          )}

          <div className="form-grid__wide">
            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? "Starting…" : "Start scrape"}
            </button>
          </div>
        </form>
      </section>

      <section className="crm__table-wrap">
        <table className="crm__table">
          <thead>
            <tr>
              <th>Target</th>
              <th>Type</th>
              <th>Pages</th>
              <th>Leads found</th>
              <th>Status</th>
              <th>Progress</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((j) => (
              <tr key={j.id}>
                <td className="crm__cell-name">{j.input}</td>
                <td className="crm__cell-muted">{j.type}</td>
                <td className="crm__cell-muted">{j.pagesCrawled}</td>
                <td className="crm__cell-muted">{j.leadsFound}</td>
                <td>
                  <span className={`tag tag--${STATUS_TONE[j.status]}`}>{j.status}</span>
                </td>
                <td>
                  <div className="progress">
                    <div className="progress__bar" style={{ width: `${j.progress}%` }} />
                  </div>
                  <span className="progress__label">{j.progress}%</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {jobs.length === 0 && (
          <div className="crm__empty">No scrape jobs yet.</div>
        )}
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
