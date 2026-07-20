// 404 for unmatched routes.
export function notFound(req, res) {
  res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` });
}

// Central error handler — keeps controllers free of try/catch boilerplate.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // Duplicate key (e.g. lead email already exists for this owner).
  if (err.code === 11000) {
    return res.status(409).json({ error: "That record already exists." });
  }
  // Mongoose validation.
  if (err.name === "ValidationError") {
    return res.status(400).json({
      error: Object.values(err.errors).map((e) => e.message).join(", "),
    });
  }
  console.error("[error]", err);
  res.status(err.status || 500).json({ error: err.message || "Server error" });
}

// Wrap async controllers so thrown errors reach errorHandler.
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
