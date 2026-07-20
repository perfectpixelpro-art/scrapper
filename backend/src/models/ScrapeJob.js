import mongoose from "mongoose";

// Tracks a scrape run (Phase 6). One row per submitted job.
const scrapeJobSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: ["url", "maps"], required: true },

    // For type "url": the site to crawl. For "maps": the search query.
    input: { type: String, required: true },
    // Optional Places params (type "maps").
    location: { type: String, default: "" },
    maxResults: { type: Number, default: 20 },

    status: {
      type: String,
      enum: ["queued", "running", "done", "failed"],
      default: "queued",
      index: true,
    },
    progress: { type: Number, default: 0 },
    pagesCrawled: { type: Number, default: 0 },
    leadsFound: { type: Number, default: 0 },
    error: { type: String, default: "" },
    jobId: { type: String, default: "" }, // BullMQ id
  },
  { timestamps: true }
);

scrapeJobSchema.methods.toJSON = function () {
  const o = this.toObject();
  o.id = o._id;
  delete o._id;
  delete o.__v;
  return o;
};

export const ScrapeJob = mongoose.model("ScrapeJob", scrapeJobSchema);
