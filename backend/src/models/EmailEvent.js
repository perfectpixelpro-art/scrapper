import mongoose from "mongoose";

// Append-only log of email lifecycle events per lead.
// Phase 3 writes `sent`; Phase 4 adds open/click/bounce/complaint via SES→SNS.
const emailEventSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", index: true },
    campaign: { type: mongoose.Schema.Types.ObjectId, ref: "Campaign", index: true },
    type: {
      type: String,
      enum: ["sent", "delivered", "open", "click", "bounce", "complaint", "failed"],
      required: true,
    },
    subject: { type: String, default: "" },
    messageId: { type: String, default: "" },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

emailEventSchema.methods.toJSON = function () {
  const o = this.toObject();
  o.id = o._id;
  delete o._id;
  delete o.__v;
  return o;
};

export const EmailEvent = mongoose.model("EmailEvent", emailEventSchema);
