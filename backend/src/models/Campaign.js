import mongoose from "mongoose";

// A sequence of email steps sent to enrolled leads (Phase 5).
const stepSchema = new mongoose.Schema(
  {
    subject: { type: String, required: true },
    html: { type: String, default: "" },
    // Days to wait AFTER this step before the next one fires.
    waitDays: { type: Number, default: 2, min: 0 },
  },
  { _id: false }
);

const campaignSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["draft", "active", "paused", "done"],
      default: "draft",
      index: true,
    },
    // Which leads to enroll on launch: "all" | "hot" | "medium" | "cold".
    targetTag: { type: String, enum: ["all", "hot", "medium", "cold"], default: "all" },
    steps: { type: [stepSchema], default: [] },
    rateLimitPerHour: { type: Number, default: 50 },
  },
  { timestamps: true }
);

campaignSchema.methods.toJSON = function () {
  const o = this.toObject();
  o.id = o._id;
  delete o._id;
  delete o.__v;
  return o;
};

export const Campaign = mongoose.model("Campaign", campaignSchema);
