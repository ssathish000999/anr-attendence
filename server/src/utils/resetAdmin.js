import "dotenv/config";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { Admin } from "../models/Admin.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function resetAdmin() {
  const rl = readline.createInterface({ input, output });
  try {
    await connectDB(process.env.MONGODB_URI);

    const rawEmail = await rl.question("Admin email: ");
    const email = rawEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(email)) {
      console.error("Invalid email address.");
      process.exit(1);
    }

    const password = await rl.question(
      "New password (minimum 8 characters): "
    );
    if (password.length < 8) {
      console.error("Password must be at least 8 characters.");
      process.exit(1);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const existing = await Admin.findOne({});

    if (existing) {
      existing.email = email;
      existing.passwordHash = passwordHash;
      await existing.save();
      console.log(`Updated admin credentials for: ${existing.email}`);
    } else {
      await Admin.create({
        email,
        passwordHash,
        organizationId: "default-org",
      });
      console.log(`Created admin account for: ${email}`);
    }
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
}

resetAdmin().catch((err) => {
  console.error("Reset admin failed:", err.message);
  process.exit(1);
});
