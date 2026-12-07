import mongoose from "mongoose";

const holidaySchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    organizationId: {
      type: String,
      default: "default-org",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

holidaySchema.index({ organizationId: 1, date: 1 }, { unique: true });

export const Holiday = mongoose.model("Holiday", holidaySchema);
