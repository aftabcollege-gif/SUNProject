// Utility helpers for Persian/RTL commerce UX.
// Production-grade: digit normalization, phone sanitization, Toman formatting.

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Convert Persian/Arabic digits in a string to English digits. */
export function toEnglishDigits(value: string): string {
  if (!value) return "";
  let out = "";
  for (const ch of value) {
    const pIdx = PERSIAN_DIGITS.indexOf(ch);
    if (pIdx > -1) {
      out += String(pIdx);
      continue;
    }
    const aIdx = ARABIC_DIGITS.indexOf(ch);
    if (aIdx > -1) {
      out += String(aIdx);
      continue;
    }
    out += ch;
  }
  return out;
}

/** Convert English digits to Persian display digits. */
export function toPersianDigits(value: string | number): string {
  return String(value ?? "").replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

/**
 * Normalize a phone input into a canonical form before sending to the API:
 * - digits converted to English
 * - spaces, dashes, parentheses removed
 * - a leading +98 / 0098 / 098 handled
 */
export function normalizePhone(value: string): string {
  let digits = toEnglishDigits(value ?? "").replace(/[^\d+]/g, "");
  if (digits.startsWith("+98")) digits = "0" + digits.slice(3);
  else if (digits.startsWith("0098")) digits = "0" + digits.slice(4);
  else if (digits.startsWith("98") && digits.length === 12) digits = "0" + digits.slice(2);
  return digits;
}

/** Iranian mobile validation: 09xxxxxxxxx (11 digits starting with 09). */
export function isValidIranMobile(value: string): boolean {
  return /^09\d{9}$/.test(normalizePhone(value));
}

/** Format an integer amount (Rial/Toman) into grouped Persian digits with the suffix. */
export function formatToman(amount: number | string, opts?: { withSuffix?: boolean }): string {
  const n = Number(amount ?? 0);
  if (!Number.isFinite(n)) return "۰";
  const grouped = Math.round(n).toLocaleString("en-US");
  const fa = toPersianDigits(grouped);
  return opts?.withSuffix ? `${fa} تومان` : fa;
}

/** Sanitize a slug field: lowercase, Persian->latin handled by caller, strip unsafe chars. */
export function sanitizeSlug(value: string): string {
  return toEnglishDigits(value)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-آ-ی]/g, "")
    .replace(/-+/g, "-");
}
