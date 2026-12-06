import mongoose from "mongoose";

const employeeSchema = new mongoose.Schema(
  {
    loomNumber: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 6,
      match: /^[A-Z0-9-]{1,6}$/,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      default: "",
      trim: true,
      maxlength: 150,
    },
    isActive: {
      type: Boolean,
      default: true,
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

employeeSchema.index({ organizationId: 1, phone: 1 }, { unique: true });
employeeSchema.index(
  { organizationId: 1, loomNumber: 1 },
  { unique: true, sparse: true }
);

export const Employee = mongoose.model("Employee", employeeSchema);
