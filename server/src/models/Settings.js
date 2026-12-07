import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema(
  {
    continuousLeaveThreshold: {
      type: Number,
      default: 3,
      min: 1,
      max: 30,
    },
    sundayHolidayEnabled: {
      type: Boolean,
      default: true,
    },
    organizationId: {
      type: String,
      default: "default-org",
      unique: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Settings = mongoose.model("Settings", settingsSchema);
