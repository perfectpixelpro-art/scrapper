import { useState } from "react";

// Phase 6 — Scraper. UI-only until worker:scraper + scrape_jobs collection.
const SEED_JOBS = [
  { id: 1, target: "agencies-directory.com", pages: 340, found: 128, status: "done", progress: 100 },
  { id: 2, target: "medspa-list.co", pages: 512, found: 74, status: "running", progress: 62 },
  { id: 3, target: "restaurant-guide.io", pages: 0, found: 0, status: "queued", progress: 0 },
  { id: 4, target: "broken-site.example", pages: 12, found: 0, status: "failed", progress: 100 },
];

const STATUS_TONE = { done: "hot", running: "medium", queued: "cold", failed: "hot" };

export default function Scraper() {
  const [seed, setSeed] = useState("");
  const [depth, setDepth] = useState("2");
  const [blockAssets, setBlockAssets] = useState(true);
  const [useProxies, setUseProxies] = useState(true);

  function startJob(e) {
    e.preventDefault();
    // TODO: POST /api/scrape-jobs → enqueue BullMQ scraper job (Phase 6).
    console.log("scrape job", { seed, depth, blockAssets, useProxies });
    setSeed("");
  }

  return (
    <>
      <header className="crm__header">
        <div>
          <h1 className="crm__title">Scraper</h1>
          <p className="crm__subtitle">
            Crawl sites for name / email / phone / website. Homepage → contact / about.
          </p>
        </div>
      </header>

      <section className="crm__stats">
        <Stat label="Total jobs" value="4" />
        <Stat label="Running" value="1" tone="medium" />
        <Stat label="Leads found" value="202" tone="hot" />
        <Stat label="Queued" value="1" tone="cold" />
      </section>

      <section className="panel">
        <h3 className="panel__title">New scrape job</h3>
        <form className="form-grid" onSubmit={startJob}>
          <div className="field form-grid__wide">
            <label className="field__label">Seed URL / domain</label>
            <input
              className="field__input"
              placeholder="https://example-directory.com"
              value={seed}
              onChange={(e) => setSeed(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field__label">Crawl depth</label>
            <select className="field__input" value={depth} onChange={(e) => setDepth(e.target.value)}>
              <option value="1">1 — homepage only</option>
              <option value="2">2 — + contact / about</option>
              <option value="3">3 — deep crawl</option>
            </select>
          </div>
          <div className="field form-grid__wide">
            <label className="field__label">Options</label>
            <div className="checks">
              <label className="check">
                <input type="checkbox" checked={blockAssets} onChange={(e) => setBlockAssets(e.target.checked)} />
                Block images / CSS / fonts (save proxy bandwidth)
              </label>
              <label className="check">
                <input type="checkbox" checked={useProxies} onChange={(e) => setUseProxies(e.target.checked)} />
                Rotate residential proxies
              </label>
            </div>
          </div>
          <div className="form-grid__wide">
            <button type="submit" className="btn btn--primary">Start scrape</button>
          </div>
        </form>
      </section>

      <section className="crm__table-wrap">
        <table className="crm__table">
          <thead>
            <tr>
              <th>Target</th>
              <th>Pages crawled</th>
              <th>Leads found</th>
              <th>Status</th>
              <th>Progress</th>
            </tr>
          </thead>
          <tbody>
            {SEED_JOBS.map((j) => (
              <tr key={j.id}>
                <td className="crm__cell-name">{j.target}</td>
                <td className="crm__cell-muted">{j.pages}</td>
                <td className="crm__cell-muted">{j.found}</td>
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
