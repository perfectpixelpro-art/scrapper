import jwt from "jsonwebtoken";

// Compact signed token embedded in tracking pixels / wrapped links.
// Payload: { o: ownerId, l: leadId, c: campaignId }
export function makeTrackToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { noTimestamp: true });
}

export function readTrackToken(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

export function trackingBase() {
  return process.env.TRACKING_BASE_URL || "http://localhost:4000";
}
