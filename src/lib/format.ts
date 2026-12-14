const pkr = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });

/** Full rupee amount with thousands separators: PKR 12,500,000 */
export function formatPKR(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  return `PKR ${pkr.format(Number(value))}`;
}

/** Compact rupee amount in millions or billions: PKR 12.5m, PKR 1.24bn */
export function formatPKRShort(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  if (Math.abs(n) >= 1_000_000_000) return `PKR ${(n / 1_000_000_000).toFixed(2)}bn`;
  if (Math.abs(n) >= 1_000_000) return `PKR ${(n / 1_000_000).toFixed(1)}m`;
  return `PKR ${pkr.format(n)}`;
}

export function formatNumber(value: number | string | null | undefined, digits = 0): string {
  if (value === null || value === undefined || value === "") return "—";
  return Number(value).toLocaleString("en-PK", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

/** 11-digit demo CNIC grouped 5-5-1 and masked except the last four: •••••-••890-1 */
export function maskCnic(last4: string): string {
  return `•••••-••${last4.slice(0, 3)}-${last4.slice(3)}`;
}

/** Groups an 11-digit number as 5-5-1 while typing: 12345-67890-1 */
export function groupCnic(digits: string): string {
  const d = digits.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 5) return d;
  if (d.length <= 10) return `${d.slice(0, 5)}-${d.slice(5)}`;
  return `${d.slice(0, 5)}-${d.slice(5, 10)}-${d.slice(10)}`;
}

export function titleCase(key: string): string {
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bPkr\b/, "PKR")
    .replace(/\bId\b/, "ID");
}

const MONEY_KEYS = /(budget|assets|value|amount|allocated|utilized|increase$|income|tax)/i;

/** Formats a value returned by the Query Explorer based on its column name. */
export function formatCell(key: string, value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") {
    if (/percent/i.test(key)) return `${formatNumber(value, 1)}%`;
    if (MONEY_KEYS.test(key)) return formatNumber(value);
    if (/(_id|year)$/i.test(key)) return String(value);
    return formatNumber(value, Number.isInteger(value) ? 0 : 1);
  }
  return String(value);
}

export function isNumericColumn(key: string, sample: unknown): boolean {
  return typeof sample === "number" && !/(_id|year)$/i.test(key);
}
