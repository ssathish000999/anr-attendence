import mongoose from "mongoose";

const companyLeaveSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    reason: { type: String, required: true, trim: true, maxlength: 150 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true },
    organizationId: { type: String, default: "default-org", index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "company_leaves" }
);

companyLeaveSchema.index({ organizationId: 1, date: 1 }, { unique: true });

export const CompanyLeave = mongoose.model("CompanyLeave", companyLeaveSchema);
