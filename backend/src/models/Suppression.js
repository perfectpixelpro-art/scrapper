import mongoose from "mongoose";

// Addresses that must never be emailed again (bounce / complaint / unsubscribe).
// Scoped per owner. The send worker checks this before every send.
const suppressionSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    email: { type: String, required: true, lowercase: true },
    reason: {
      type: String,
      enum: ["bounce", "complaint", "unsubscribe", "manual"],
      required: true,
    },
  },
  { timestamps: true }
);

suppressionSchema.index({ owner: 1, email: 1 }, { unique: true });

export const Suppression = mongoose.model("Suppression", suppressionSchema);
