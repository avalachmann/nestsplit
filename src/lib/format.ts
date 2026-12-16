// Display helpers.

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const cents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

// $1,234 (whole dollars) or $1,234.56 when exact is true.
export const money = (n: number, exact = false) => (exact ? cents : dollars).format(n);

export const miles = (n: number | null) =>
  n === null || n === undefined ? "Distance unknown" : `${Number(n).toFixed(1)} mi to campus`;

// "Aug 15, 2027" from a yyyy-mm-dd date, without time zone shifts.
export function shortDate(iso: string | null) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
