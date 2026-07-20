import mongoose from "mongoose";

const leadSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: "" },
    website: { type: String, trim: true, default: "" },
    tag: { type: String, enum: ["hot", "medium", "cold"], default: "cold" },
    status: {
      type: String,
      enum: [
        "New",
        "Sequenced",
        "Opened",
        "Clicked",
        "Replied",
        "Bounced",
        "Unsubscribed",
      ],
      default: "New",
    },
    // per-lead send progress (Phase 5)
    sent: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    // verification result (Phase 6)
    verification: {
      type: String,
      enum: ["unverified", "valid", "risky", "invalid"],
      default: "unverified",
    },
    source: { type: String, default: "manual" }, // manual | import | scrape
  },
  { timestamps: true }
);

// One address per owner — prevents duplicate leads.
leadSchema.index({ owner: 1, email: 1 }, { unique: true });

leadSchema.methods.toJSON = function () {
  const o = this.toObject();
  o.id = o._id;
  delete o._id;
  delete o.__v;
  return o;
};

export const Lead = mongoose.model("Lead", leadSchema);
