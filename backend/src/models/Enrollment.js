import mongoose from "mongoose";

// One lead's independent progress through a campaign's steps (Phase 5).
// Each lead advances on its own timeline — the scheduler drives these.
const enrollmentSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    campaign: { type: mongoose.Schema.Types.ObjectId, ref: "Campaign", required: true, index: true },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", required: true },
    email: { type: String, required: true },
    // Index of the NEXT step to send.
    currentStep: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["active", "completed", "stopped"],
      default: "active",
      index: true,
    },
    // When the current step is due to send.
    nextRunAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

enrollmentSchema.index({ campaign: 1, lead: 1 }, { unique: true });

export const Enrollment = mongoose.model("Enrollment", enrollmentSchema);
