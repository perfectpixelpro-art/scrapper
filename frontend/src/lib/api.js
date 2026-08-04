// Tiny fetch wrapper around the backend API.
// Base URL comes from Vite env; falls back to the local API port.
const BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

const TOKEN_KEY = "scrapper_token";

export const auth = {
  get token() {
    return localStorage.getItem(TOKEN_KEY);
  },
  set token(v) {
    if (v) localStorage.setItem(TOKEN_KEY, v);
    else localStorage.removeItem(TOKEN_KEY);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
  },
};

async function request(path, { method = "GET", body, params } = {}) {
  const url = new URL(BASE + path);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v);
    });
  }

  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (auth.token) headers.Authorization = `Bearer ${auth.token}`;

  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* no body */
  }

  if (!res.ok) {
    // Auto-logout on expired/invalid token.
    if (res.status === 401 && auth.token) auth.clear();
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  // ---- auth ----
  register: (payload) => request("/api/auth/register", { method: "POST", body: payload }),
  login: (payload) => request("/api/auth/login", { method: "POST", body: payload }),
  me: () => request("/api/auth/me"),

  // ---- leads ----
  listLeads: (params) => request("/api/leads", { params }),
  createLead: (payload) => request("/api/leads", { method: "POST", body: payload }),
  updateLead: (id, payload) => request(`/api/leads/${id}`, { method: "PATCH", body: payload }),
  deleteLead: (id) => request(`/api/leads/${id}`, { method: "DELETE" }),
  importLeads: (leads) => request("/api/leads/import", { method: "POST", body: { leads } }),

  // ---- send ----
  sendToLead: (payload) => request("/api/send", { method: "POST", body: payload }),
  listEvents: (leadId) => request("/api/send/events", { params: { leadId } }),

  // ---- scrape ----
  scrapeConfig: () => request("/api/scrape/config"),
  createScrape: (payload) => request("/api/scrape", { method: "POST", body: payload }),
  listScrapes: () => request("/api/scrape"),

  // ---- verify ----
  verifyBatch: () => request("/api/verify/batch", { method: "POST" }),
  verifyStats: () => request("/api/verify/stats"),
  verifyResults: () => request("/api/verify/results"),

  // ---- campaigns ----
  listCampaigns: () => request("/api/campaigns"),
  createCampaign: (payload) => request("/api/campaigns", { method: "POST", body: payload }),
  updateCampaign: (id, payload) => request(`/api/campaigns/${id}`, { method: "PATCH", body: payload }),
  launchCampaign: (id) => request(`/api/campaigns/${id}/launch`, { method: "POST" }),
  pauseCampaign: (id) => request(`/api/campaigns/${id}/pause`, { method: "POST" }),
  deleteCampaign: (id) => request(`/api/campaigns/${id}`, { method: "DELETE" }),
  campaignRecipients: (id) => request(`/api/campaigns/${id}/recipients`),
};
