// convert a Date object to a YYYY-MM-DD string in local time
export function toLocalYmd(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0"); // months are 0-based
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// parse a date string in YYYY-MM-DD format as a Date object in local time
export function parseYmd(s: string) {
const [y, m, d] = s.split("-").map(Number);
return new Date(y, m - 1, d); // months are 0-based
}

// get the first day of the month for a given YYYY-MM-DD date string
export function firstDayOfMonth(yyyyMmDd: string) {
const [y, m] = yyyyMmDd.split("-").map(Number);
return new Date(y, m - 1, 1);
}

// get the last day of the month for a given YYYY-MM-DD date string
export function lastDayOfMonth(yyyyMmDd: string) {
const [y, m] = yyyyMmDd.split("-").map(Number);
return new Date(y, m, 0, 23, 59, 59, 999); // day 0 of next month is last day of current month
}

// start time of day (00:00:00.000) for a given YYYY-MM-DD date string
export function startOfDayYmd(yyyyMmDd: string) {
const d = parseYmd(yyyyMmDd);
d.setHours(0, 0, 0, 0);
return d;
}

// end time of day (23:59:59.999) for a given YYYY-MM-DD date string
export function endOfDayYmd(yyyyMmDd: string) {
const d = parseYmd(yyyyMmDd);
d.setHours(23, 59, 59, 999);
return d;
}