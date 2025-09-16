// YYYY-MM-DD from a Date in local time
export function isoDayLocal(d: Date) { // toISOString -> isoDayLocal because of timezone issues (UTC gives +1 day)
  const y = d.getFullYear();
  const m = d.getMonth() + 1; // months start at 0
  const day = d.getDate();
  return `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// build a local date from a YYYY-MM-DD string
// custom parse to avoid timezone issues of Date.parse
export function parseYmd(yyyyMmDd: string, h = 0, min = 0, s = 0, ms = 0) {
  const [y, m, d] = yyyyMmDd.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, h, min, s, ms); //when no month/day, default to Jan 1

}

// date range for a month
export function firstDayOfMonth(yyyyMmDd: string) {
  const [y, m] = yyyyMmDd.split("-").map(Number);
  return new Date(y, m - 1, 1, 0, 0, 0, 0);
}

export function lastDayOfMonth(yyyyMmDd: string) {
  const [y, m] = yyyyMmDd.split("-").map(Number);
  return new Date(y, m, 0, 23, 59, 59, 999);
}

// boundary times for a single day
export function startOfDayYmd(yyyyMmDd: string) {
  return parseYmd(yyyyMmDd, 0, 0, 0, 0);
}

export function endOfDayYmd(yyyyMmDd: string) {
  return parseYmd(yyyyMmDd, 23, 59, 59, 999);
}
