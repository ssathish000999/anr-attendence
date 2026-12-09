import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { Employee } from "../models/Employee.js";
import { Settings } from "../models/Settings.js";
import { ensureOptionalPhoneIndex } from "./ensureOptionalPhoneIndex.js";

const FIRST_NAMES = [
  "Ravi", "Priya", "Karthik", "Anitha", "Suresh", "Divya", "Manoj", "Lakshmi",
  "Vignesh", "Meenakshi", "Arjun", "Kavitha", "Deepak", "Nandhini", "Senthil",
  "Revathi", "Prakash", "Shalini", "Bala", "Janani", "Ramesh", "Swathi",
  "Ganesh", "Keerthana", "Murugan",
];
const LAST_NAMES = [
  "Kumar", "Sharma", "Raja", "Devi", "Babu", "Bharathi", "Verma", "Narayanan",
  "Sundaram", "Nair", "Patel", "Krishnan", "Iyer", "Reddy", "Subramanian",
  "Venkatesh", "Mohan", "Selvam", "Gopal", "Prasad",
];
const STREETS = [
  "Gandhi Nagar", "Lake View Road", "Temple Street", "Nehru Colony", "Market Road",
  "Cross Street", "Park Avenue", "Station Road", "Bharathi Salai", "Kovil Street",
];
const AREAS = [
  "Anna Salai, Chennai", "Velachery, Chennai", "Mylapore, Chennai", "Tambaram, Chennai",
  "Adyar, Chennai", "T. Nagar, Chennai", "Guindy, Chennai", "Chromepet, Chennai",
  "Porur, Chennai", "Perambur, Chennai",
];

function buildDemoEmployees(organizationId) {
  return Array.from({ length: 100 }, (_, index) => {
    const first = FIRST_NAMES[index % FIRST_NAMES.length];
    const last = LAST_NAMES[Math.floor(index / 5) % LAST_NAMES.length];
    const numSuffix = index >= 25 ? ` ${Math.floor(index / 25) + 1}` : "";
    const phoneMid = String(100 + index).padStart(3, "0");
    const phoneEnd = String(1100 + ((index * 37) % 8800)).padStart(4, "0");
    const streetNo = ((index * 3 + 7) % 95) + 1;
    return {
      loomNumber: String(index + 1),
      name: `${first} ${last}${numSuffix}`.trim(),
      phone: `+91 984${phoneMid.slice(0, 2)} ${phoneMid.slice(2)}${phoneEnd}`,
      address: `${streetNo} ${STREETS[index % STREETS.length]}, ${AREAS[(index * 3) % AREAS.length]}`,
      isActive: true,
      organizationId,
    };
  });
}

async function seed() {
  const organizationId = "default-org";
  const withDemo = process.argv.includes("--demo");

  await connectDB(process.env.MONGODB_URI);
  await ensureOptionalPhoneIndex(Employee);

  await Settings.findOneAndUpdate(
    { organizationId },
    { $setOnInsert: { continuousLeaveThreshold: 3, organizationId } },
    { upsert: true }
  );

  if (withDemo) {
    const count = await Employee.countDocuments({ organizationId });
    if (count === 0) {
      await Employee.insertMany(buildDemoEmployees(organizationId));
      console.log("Seeded 100 demo employees.");
    } else {
      console.log(`Skipped demo employees (${count} already exist).`);
    }
  } else {
    console.log("Seeded default settings. Create your admin account in the app setup screen.");
  }

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
