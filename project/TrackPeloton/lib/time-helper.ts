function parse12h(raw: string): { h: number; m: number; ap: "AM" | "PM" } {
  let s = (raw || "").trim().toUpperCase();

  // Decide AM/PM (default AM if missing)
  const ap: "AM" | "PM" = s.includes("PM") ? "PM" : s.includes("AM") ? "AM" : "AM";

  // Remove AM/PM markers
  s = s.replace("AM", "").replace("PM", "").trim();

  // Keep only digits and a single colon
  const keepDigitsColon = (t: string) =>
    [...t].filter((c) => (c >= "0" && c <= "9") || c === ":").join("");
  s = keepDigitsColon(s);

  // Split hour/minute
  let [hh, mm] = s.split(":");
  if (!hh) hh = "12";
  if (!mm) mm = "00";

  // Remove any stray non-digits (defensive) and parse
  const onlyDigits = (t: string) => [...t].filter((c) => c >= "0" && c <= "9").join("");
  let h = parseInt(onlyDigits(hh) || "12", 10);
  let m = parseInt(onlyDigits(mm) || "0", 10);

  // Clamp to valid 12h clock ranges
  if (!(h >= 1 && h <= 12)) h = 12;
  if (!(m >= 0 && m <= 59)) m = 0;

  return { h, m, ap };
}

function fmt12(h: number, m: number, ap: "AM" | "PM") {
  const mm = String(Math.max(0, Math.min(59, m))).padStart(2, "0");
  let h12 = h;
  if (h12 < 1 || h12 > 12) h12 = 12;
  return `${h12}:${mm} ${ap}`;
}

function toMinutes(h: number, m: number, ap: "AM" | "PM") {
  const h24 = (h % 12) + (ap === "PM" ? 12 : 0);
  return h24 * 60 + m;
}

function fromMinutes(total: number): { h: number; m: number; ap: "AM" | "PM" } {
  const day = 24 * 60;
  let t = ((total % day) + day) % day; // wrap safely
  const h24 = Math.floor(t / 60);
  const m = t % 60;
  const ap: "AM" | "PM" = h24 >= 12 ? "PM" : "AM";
  let h = h24 % 12;
  if (h === 0) h = 12;
  return { h, m, ap };
}

export function isTime12h(s: string) {
  try {
    parse12h(s);
    return true;
  } catch {
    return false;
  }
}

export function normalizeTime12h(raw: string) {
  const { h, m, ap } = parse12h(raw);
  return fmt12(h, m, ap);
}

// Combine a YYYY-MM-DD date and h:mm AM/PM time into a Date object
export function combineDateAndTime12h(yyyyMmDd: string, time12: string) {
  const { h, m, ap } = parse12h(time12);
  const h24 = (h % 12) + (ap === "PM" ? 12 : 0);
  const [y, mon, d] = yyyyMmDd.split("-").map(Number);
  return new Date(y, (mon || 1) - 1, d || 1, h24, m, 0, 0);
}
// Format a date as h:mm AM/PM
export function formatTime12h(dateLike: string | number | Date) {
  const d = new Date(dateLike);
  const h24 = d.getHours();
  const m = d.getMinutes();
  const ap: "AM" | "PM" = h24 >= 12 ? "PM" : "AM";
  let h = h24 % 12;
  if (h === 0) h = 12;
  return fmt12(h, m, ap);
}

export function durationMs(mins: number) {
  return Math.max(0, mins) * 60 * 1000;
}

export function withEnd(start: Date, minutes: number) {
  const end = new Date(start);
  end.setMinutes(end.getMinutes() + Math.max(0, minutes));
  return { start, end };
}

export function addDays(d: Date, days: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}

export function weeksToDays(interval: number) {
  return (interval || 1) * 7;
}

export function weekdayName(d: Date) {
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()];
}

// up to 3 colored dots for UI
export const DOTS = [{ color: "#6C9BD2" }, { color: "#4ADE80" }, { color: "#A78BFA" }];
