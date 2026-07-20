import mongoose from "mongoose";

// One verification result per email check (syntax → MX → SMTP).
const verificationResultSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", index: true },
    email: { type: String, required: true, lowercase: true },
    syntax: { type: String, enum: ["pass", "fail", "—"], default: "—" },
    mx: { type: String, enum: ["pass", "fail", "—"], default: "—" },
    smtp: { type: String, enum: ["pass", "fail", "unknown", "—"], default: "—" },
    result: { type: String, enum: ["valid", "risky", "invalid"], required: true },
  },
  { timestamps: true }
);

verificationResultSchema.methods.toJSON = function () {
  const o = this.toObject();
  o.id = o._id;
  delete o._id;
  delete o.__v;
  return o;
};

export const VerificationResult = mongoose.model(
  "VerificationResult",
  verificationResultSchema
);
