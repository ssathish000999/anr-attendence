import { ApiError } from "./ApiError.js";

export function extractTenDigitPhone(rawPhone) {
  let digits = String(rawPhone || "").trim().replace(/[\s\-()]/g, "");
  if (digits.startsWith("+91")) digits = digits.slice(3);
  else if (digits.startsWith("91") && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);
  return digits;
}

export function formatPhoneDisplay(rawPhone) {
  const clean = extractTenDigitPhone(rawPhone);
  if (/^\d{10}$/.test(clean)) return `+91 ${clean.slice(0, 5)} ${clean.slice(5)}`;
  return String(rawPhone || "").trim();
}

export function normalizePhoneForStorage(rawPhone) {
  const value = String(rawPhone ?? "").trim();
  if (!value) return null;
  if (!/^(?:\+91)?\d{10}$/.test(value)) {
    throw new ApiError(400, "Phone number must be 10 digits, optionally prefixed with +91");
  }
  const digits = value.startsWith("+91") ? value.slice(3) : value;
  return `+91${digits}`;
}
