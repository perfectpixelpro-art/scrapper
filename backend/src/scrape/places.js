// Google Places API (Places API v1) — compliant source of business
// name / phone / website / address. Emails are NOT provided by Google;
// they come from scraping each business's website afterwards.
//
// Requires GOOGLE_PLACES_API_KEY in .env.
const TEXT_SEARCH_URL = "https://places.googleapis.com/v1/places:searchText";

export function placesEnabled() {
  return Boolean(process.env.GOOGLE_PLACES_API_KEY);
}

// Search businesses by free-text query (e.g. "med spas in Austin TX").
// Returns [{ name, phone, website, address }]. Paginates up to maxResults.
export async function searchPlaces(query, { maxResults = 20 } = {}) {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new Error("GOOGLE_PLACES_API_KEY is not set");

  const results = [];
  let pageToken = null;

  while (results.length < maxResults) {
    const body = { textQuery: query, pageSize: Math.min(20, maxResults - results.length) };
    if (pageToken) body.pageToken = pageToken;

    const res = await fetch(TEXT_SEARCH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask":
          "places.displayName,places.internationalPhoneNumber," +
          "places.websiteUri,places.formattedAddress,nextPageToken",
      },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error?.message || `Places API error ${res.status}`);
    }

    for (const p of data.places || []) {
      results.push({
        name: p.displayName?.text || "",
        phone: p.internationalPhoneNumber || "",
        website: p.websiteUri || "",
        address: p.formattedAddress || "",
      });
    }

    pageToken = data.nextPageToken;
    if (!pageToken) break;
    // Places requires a short delay before a page token becomes valid.
    await new Promise((r) => setTimeout(r, 2000));
  }

  return results.slice(0, maxResults);
}
