export type RevenuePeriodPreset = "last30" | "month" | "previousMonth";

export function revenueVietnamDay(now = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(now);
}

export function revenuePeriod(preset: RevenuePeriodPreset = "last30", now = new Date()) {
  const today = revenueVietnamDay(now);
  const civilDate = new Date(`${today}T00:00:00Z`);
  const day = (date: Date) => date.toISOString().slice(0, 10);
  if (preset === "month") return { start: today.slice(0, 8) + "01", end: today };
  if (preset === "previousMonth") {
    const end = new Date(Date.UTC(civilDate.getUTCFullYear(), civilDate.getUTCMonth(), 0));
    return { start: day(new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1))), end: day(end) };
  }
  civilDate.setUTCDate(civilDate.getUTCDate() - 29);
  return { start: day(civilDate), end: today };
}
