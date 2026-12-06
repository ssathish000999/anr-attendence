import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { connectDB } from "./config/db.js";
import { Admin } from "./models/Admin.js";
import { Employee } from "./models/Employee.js";
import authRoutes from "./routes/auth.routes.js";
import employeesRoutes from "./routes/employees.routes.js";
import attendanceRoutes from "./routes/attendance.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import reportsRoutes from "./routes/reports.routes.js";
import settingsRoutes from "./routes/settings.routes.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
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
    // Ensure empty loomNumber values are unset for sparse unique index
    await Employee.collection.updateMany(
      { $or: [{ loomNumber: "" }, { loomNumber: null }] },
      { $unset: { loomNumber: "" } }
    );
    app.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  });
