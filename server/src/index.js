import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { connectDB } from "./config/db.js";
import { Admin } from "./models/Admin.js";
import { Attendance } from "./models/Attendance.js";
import { Employee } from "./models/Employee.js";
import authRoutes from "./routes/auth.routes.js";
import employeesRoutes from "./routes/employees.routes.js";
import attendanceRoutes from "./routes/attendance.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import reportsRoutes from "./routes/reports.routes.js";
import settingsRoutes from "./routes/settings.routes.js";
import holidaysRoutes from "./routes/holidays.routes.js";
import companyLeavesRoutes from "./routes/companyLeaves.routes.js";
import { ensureOptionalPhoneIndex } from "./utils/ensureOptionalPhoneIndex.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";

const app = express();
const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV === "production") {
  const missing = ["MONGODB_URI", "JWT_SECRET", "CLIENT_URL"].filter(
    (key) => !process.env[key] || !process.env[key].trim()
  );
  if (missing.length > 0) {
    console.error(
      `Missing required production environment variables: ${missing.join(", ")}`
    );
    process.exit(1);
  }
  const secret = process.env.JWT_SECRET.trim();
  if (
    secret.length < 32 ||
    secret === "replace-with-a-long-random-string" ||
    secret === "change-this-to-a-long-random-secret-key"
  ) {
    console.error(
      "JWT_SECRET must be at least 32 characters and not a placeholder value in production."
    );
    process.exit(1);
  }
}

const allowedOrigin = (
  process.env.CLIENT_URL || "http://localhost:5173"
).replace(/\/+$/, "");

app.set("trust proxy", 1);
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (origin.replace(/\/+$/, "") === allowedOrigin) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

app.get("/api/v1/health", (_req, res) => {
  res.json({ success: true, data: { status: "ok" }, message: "Healthy" });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/employees", employeesRoutes);
app.use("/api/v1/attendance", attendanceRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/api/v1/reports", reportsRoutes);
app.use("/api/v1/settings", settingsRoutes);
app.use("/api/v1/holidays", holidaysRoutes);
app.use("/api/v1/company-leaves", companyLeavesRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

connectDB(process.env.MONGODB_URI)
  .then(async () => {
    // Migrate legacy admin docs: drop name/username, remove docs without email
    await Admin.collection.updateMany(
      {},
      { $unset: { name: "", username: "" } }
    );
    await Admin.deleteMany({
      $or: [{ email: { $exists: false } }, { email: "" }],
    });
    await ensureOptionalPhoneIndex(Employee);
    // Ensure empty loomNumber values are unset for sparse unique index
    await Employee.collection.updateMany(
      { $or: [{ loomNumber: "" }, { loomNumber: null }] },
      { $unset: { loomNumber: "" } }
    );
    // Migrate legacy attendance records with status "leave" to "absent"
    await Attendance.collection.updateMany(
      { status: "leave" },
      { $set: { status: "absent" } }
    );
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server listening on http://0.0.0.0:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  });
