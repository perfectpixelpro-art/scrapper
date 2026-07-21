// Merge-tag substitution for subjects and bodies.
// Supported: {{name}} {{firstName}} {{company}} {{website}} {{email}} {{phone}}
//
// Unknown or empty tags fall back to a neutral value so a recipient never
// sees a raw "{{name}}" in their inbox.
const FALLBACKS = {
  name: "there",
  firstName: "there",
  company: "your business",
  website: "",
  email: "",
  phone: "",
};

// Build the substitution values from a lead document.
export function varsFromLead(lead) {
  if (!lead) return {};
  const full = (lead.name || "").trim();
  return {
    name: full,
    firstName: full.split(/\s+/)[0] || "",
    company: full,
    website: lead.website || "",
    email: lead.email || "",
    phone: lead.phone || "",
  };
}

// Replace {{tag}} occurrences. Whitespace inside the braces is tolerated.
export function renderTemplate(str, vars = {}) {
  if (!str) return str;
  return str.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, key) => {
    const value = vars[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return String(value);
    }
    // Empty/missing → neutral fallback (or drop the tag entirely).
    return FALLBACKS[key] ?? "";
  });
}
