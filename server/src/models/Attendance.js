import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    status: {
      type: String,
      enum: ["present", "absent", "half", "leave"],
      required: true,
    },
    halfDayType: {
      type: String,
      enum: ["first", "second", null],
      default: null,
    },
    note: {
      type: String,
      default: "",
      trim: true,
      maxlength: 200,
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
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

attendanceSchema.pre("validate", function (next) {
  if (this.status === "half" && !["first", "second"].includes(this.halfDayType)) {
    this.invalidate(
      "halfDayType",
      "halfDayType ('first' or 'second') is required when status is 'half'"
    );
  }
  if (this.status !== "half") {
    this.halfDayType = null;
  }
  next();
});

attendanceSchema.index({ employeeId: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1 });
attendanceSchema.index({ organizationId: 1, date: 1 });

export const Attendance = mongoose.model("Attendance", attendanceSchema);
