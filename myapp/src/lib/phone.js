export function hasPhone(phone) {
  return Boolean(phone && String(phone).trim().length > 0);
}

export function formatTelHref(phone) {
  if (!phone) return "";
  let cleaned = String(phone).replace(/[^\d+]/g, "");
  if (cleaned.startsWith("0") && cleaned.length === 11) {
    cleaned = cleaned.slice(1);
  }
  if (/^\d{10}$/.test(cleaned)) {
    return `tel:+91${cleaned}`;
  }
  return `tel:${cleaned}`;
}
