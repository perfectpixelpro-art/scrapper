import { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { api } from "../../lib/api";

// Lead fields we can import into. `name` + `email` are required.
const FIELDS = [
  { key: "name", label: "Name", required: true },
  { key: "email", label: "Email", required: true },
  { key: "phone", label: "Phone", required: false },
  { key: "website", label: "Website", required: false },
  { key: "tag", label: "Tag (hot/medium/cold)", required: false },
];

const IGNORE = "__ignore__";

// Best-effort guess: match a lead field to a column header by name.
function guessColumn(fieldKey, headers) {
  const aliases = {
    name: ["name", "full name", "contact", "contact name", "person"],
    email: ["email", "email address", "e-mail", "mail"],
    phone: ["phone", "phone number", "mobile", "tel", "telephone"],
    website: ["website", "site", "url", "domain", "web"],
    tag: ["tag", "label", "priority", "temperature"],
  };
  const wanted = aliases[fieldKey] || [fieldKey];
  const found = headers.find((h) => wanted.includes(String(h).trim().toLowerCase()));
  return found ?? IGNORE;
}

export default function ImportModal({ onClose, onImported }) {
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState([]);
  const [rows, setRows] = useState([]); // array of objects keyed by header
  const [mapping, setMapping] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  function handleFile(e) {
    setError("");
    setResult(null);
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const wb = XLSX.read(ev.target.result, { type: "array" });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(sheet, { defval: "" });
        if (!json.length) {
          setError("That file has no rows.");
          return;
        }
        const cols = Object.keys(json[0]);
        setHeaders(cols);
        setRows(json);
        // Auto-map on load.
        const auto = {};
        FIELDS.forEach((f) => (auto[f.key] = guessColumn(f.key, cols)));
        setMapping(auto);
      } catch {
        setError("Could not read that file. Use a .csv or .xlsx export.");
      }
    };
    reader.onerror = () => setError("Failed to read the file.");
    reader.readAsArrayBuffer(file);
  }

  // Build the mapped lead objects from rows + current mapping.
  const mapped = useMemo(() => {
    if (!rows.length) return [];
    return rows
      .map((r) => {
        const lead = {};
        for (const f of FIELDS) {
          const col = mapping[f.key];
          if (col && col !== IGNORE) lead[f.key] = String(r[col] ?? "").trim();
        }
        return lead;
      })
      .filter((l) => l.name && l.email);
  }, [rows, mapping]);

  const nameMapped = mapping.name && mapping.name !== IGNORE;
  const emailMapped = mapping.email && mapping.email !== IGNORE;
  const canImport = nameMapped && emailMapped && mapped.length > 0 && !busy;

  async function runImport() {
    setBusy(true);
    setError("");
    try {
      const res = await api.importLeads(mapped);
      setResult(res);
      onImported?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal" onMouseDown={onClose}>
      <div
        className="modal__card modal__card--wide"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal__head">
          <h2 className="modal__title">Import leads</h2>
          <button className="modal__close" onClick={onClose}>
            ✕
          </button>
        </div>

        {result ? (
          <div className="import__done">
            <p className="import__done-line">
              <strong>{result.inserted}</strong> leads imported.
            </p>
            <p className="import__done-line import__done-muted">
              {result.skipped} skipped (duplicates or missing name/email).
            </p>
            <div className="modal__actions">
              <button className="btn btn--primary" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="import__drop">
              <label className="btn btn--ghost import__file-btn">
                Choose .csv / .xlsx file
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFile}
                  hidden
                />
              </label>
              {fileName && <span className="import__filename">{fileName}</span>}
            </div>

            {headers.length > 0 && (
              <>
                <p className="import__hint">
                  Map your columns to lead fields. We guessed where we could.
                </p>
                <div className="import__map">
                  {FIELDS.map((f) => (
                    <div className="field" key={f.key}>
                      <label className="field__label">
                        {f.label}
                        {f.required && <span className="import__req"> *</span>}
                      </label>
                      <select
                        className="field__input"
                        value={mapping[f.key] ?? IGNORE}
                        onChange={(e) =>
                          setMapping((m) => ({ ...m, [f.key]: e.target.value }))
                        }
                      >
                        <option value={IGNORE}>— ignore —</option>
                        {headers.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>

                <p className="import__summary">
                  {mapped.length} of {rows.length} rows ready to import
                  {!nameMapped || !emailMapped
                    ? " — map both Name and Email to continue."
                    : "."}
                </p>
              </>
            )}

            {error && <span className="modal__error">{error}</span>}

            <div className="modal__actions">
              <button className="btn btn--ghost" onClick={onClose}>
                Cancel
              </button>
              <button
                className="btn btn--primary"
                onClick={runImport}
                disabled={!canImport}
              >
                {busy ? "Importing…" : `Import ${mapped.length} leads`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
