import { format, subDays } from "date-fns";

export const ATTENDANCE_STATUSES = [
  {
    key: "present",
    code: "P",
    label: "Present",
    shortLabel: "Present",
    colorToken: "present",
  },
  {
    key: "absent",
    code: "A",
    label: "Absent",
    shortLabel: "Absent",
    colorToken: "absent",
  },
  {
    key: "half",
    code: "H",
    label: "Half Day",
    shortLabel: "Half Day",
    colorToken: "half",
  },
  {
    key: "leave",
    code: "L",
    label: "Leave",
    shortLabel: "Leave",
    colorToken: "leave",
  },
];

export const HALF_DAY_OPTIONS = [
  { key: "first", label: "1st Half", shortLabel: "1st Half", badge: "1" },
  { key: "second", label: "2nd Half", shortLabel: "2nd Half", badge: "2" },
];

const FIRST_NAMES = [
  "Ravi",
  "Priya",
  "Karthik",
  "Anitha",
  "Suresh",
  "Divya",
  "Manoj",
  "Lakshmi",
  "Vignesh",
  "Meenakshi",
  "Arjun",
  "Kavitha",
  "Deepak",
  "Nandhini",
  "Senthil",
  "Revathi",
  "Prakash",
  "Shalini",
  "Bala",
  "Janani",
  "Ramesh",
  "Swathi",
  "Ganesh",
  "Keerthana",
  "Murugan",
];

const LAST_NAMES = [
  "Kumar",
  "Sharma",
  "Raja",
  "Devi",
  "Babu",
  "Bharathi",
  "Verma",
  "Narayanan",
  "Sundaram",
  "Nair",
  "Patel",
  "Krishnan",
  "Iyer",
  "Reddy",
  "Subramanian",
  "Venkatesh",
  "Mohan",
  "Selvam",
  "Gopal",
  "Prasad",
];

const STREETS = [
  "Gandhi Nagar",
  "Lake View Road",
  "Temple Street",
  "Nehru Colony",
  "Market Road",
  "Cross Street",
  "Park Avenue",
  "Station Road",
  "Bharathi Salai",
  "Kovil Street",
];

const AREAS = [
  "Anna Salai, Chennai",
  "Velachery, Chennai",
  "Mylapore, Chennai",
  "Tambaram, Chennai",
  "Adyar, Chennai",
  "T. Nagar, Chennai",
  "Guindy, Chennai",
  "Chromepet, Chennai",
  "Porur, Chennai",
  "Perambur, Chennai",
];

export function createDemoEmployees() {
  const baseTime = new Date("2026-11-01T09:00:00Z").getTime();
  return Array.from({ length: 100 }, (_, index) => {
    const first = FIRST_NAMES[index % FIRST_NAMES.length];
    const last = LAST_NAMES[Math.floor(index / 5) % LAST_NAMES.length];
    const numSuffix = index >= 25 ? ` ${Math.floor(index / 25) + 1}` : "";
    const phoneMid = String(100 + index).padStart(3, "0");
    const phoneEnd = String(1100 + ((index * 37) % 8800)).padStart(4, "0");
    const streetNo = ((index * 3 + 7) % 95) + 1;
    const street = STREETS[index % STREETS.length];
    const area = AREAS[(index * 3) % AREAS.length];

    return {
      id: `emp-${index + 1}`,
      name: `${first} ${last}${numSuffix}`.trim(),
      phone: `+91 984${phoneMid.slice(0, 2)} ${phoneMid.slice(2)}${phoneEnd}`,
      address: `${streetNo} ${street}, ${area}`,
      isActive: true,
      createdAt: new Date(baseTime + index * 60000).toISOString(),
    };
  });
}

export const MOCK_EMPLOYEES = createDemoEmployees();

export function toDateKey(date = new Date()) {
  return format(date, "yyyy-MM-dd");
}

function buildSeedRecordsForDate(dateKey, seedOffset = 0, employees = MOCK_EMPLOYEES) {
  const records = {};
  employees.forEach((emp, idx) => {
    if (seedOffset === 0 && idx >= 72) {
      return;
    }

    const roll = (idx + seedOffset * 7) % 20;
    let status = "present";
    let halfDayType = null;
    let note = "";

    if (roll === 2 || roll === 14) {
      status = "absent";
      if (idx === 2) note = "Informed sick in morning";
    } else if (roll === 5) {
      status = "half";
      halfDayType = "first";
      note = "Bank work afternoon";
    } else if (roll === 11) {
      status = "half";
      halfDayType = "second";
    } else if (roll === 8) {
      status = "leave";
      note = "Family function";
    }

    records[emp.id] = {
      employeeId: emp.id,
      date: dateKey,
      status,
      halfDayType,
      note,
    };
  });
  return records;
}

export function getInitialAttendanceByDate() {
  const today = new Date();
  const todayKey = toDateKey(today);
  const yesterdayKey = toDateKey(subDays(today, 1));
  const twoDaysAgoKey = toDateKey(subDays(today, 2));

  return {
    [todayKey]: buildSeedRecordsForDate(todayKey, 0),
    [yesterdayKey]: buildSeedRecordsForDate(yesterdayKey, 1),
    [twoDaysAgoKey]: buildSeedRecordsForDate(twoDaysAgoKey, 2),
  };
}
