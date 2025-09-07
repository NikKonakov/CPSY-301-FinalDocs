import { parseYmd } from "./date-helper";

// h:mm AM/PM format check
export function isTime12h(s: string) {
  return /^(0?[1-9]|1[0-2]):[0-5]\d\s?(AM|PM)$/i.test(s.trim());
}

// Normalize a time string to "h:mm AM/PM", defaulting missing parts
export function normalizeTime12h(raw: string) {
  let s = raw.trim().toUpperCase().replace(/\s+/g, "");
  const ampmMatch = s.match(/AM|PM/);
  const ampm = ampmMatch ? ampmMatch[0] : "AM"; // default to AM if missing
  s = s.replace(/AM|PM/g, ""); // remove AM/PM for parsing
  const parts = s.split(":");
  let h = parts[0]?.replace(/\D/g, "") || "12";
  let m = (parts[1] || "00").replace(/\D/g, "");
  let hour = Math.max(1, Math.min(12, parseInt(h || "12", 10)));
  let minute = Math.max(0, Math.min(59, parseInt(m || "0", 10)));
  return `${hour}:${String(minute).padStart(2, "0")} ${ampm}`;
}

// Adjust time by minutes, wrapping around midnight
export function adjustMinutes12h(time: string, minutesGap: number) {
  const t = normalizeTime12h(time);
  const [, hourString, minuteString, ampm] = t.match(/(0?[1-9]|1[0-2]):([0-5]\d)\s?(AM|PM)/i)!; // index 0 is full match, so skip with a comma
  let h = parseInt(hourString, 10);
  let m = parseInt(minuteString, 10);
  let total = (h % 12) * 60 + (ampm.toUpperCase() === "PM" ? 12 * 60 : 0) + m; // convert to minutes since midnight
  total += minutesGap;
  total = ((total % (24 * 60)) + (24 * 60)) % (24 * 60); // wrap within 0 ~ 1439 minutes(24h), always positive even when minutesGap is negative
  const isPM = total >= 12 * 60;
  let hour24 = Math.floor(total / 60);
  let minute = total % 60;
  let hour12 = hour24 % 12;
  if (hour12 === 0) hour12 = 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${isPM ? "PM" : "AM"}`;
}

// Toggle AM/PM
export function toggleAmPm(time: string) {
  const t = normalizeTime12h(time);
  return t.endsWith("AM") ? t.replace(/AM$/, "PM") : t.replace(/PM$/, "AM");
}

// Combine a YYYY-MM-DD date and h:mm AM/PM time into a Date object
export function combineDateAndTime12h(yyyyMmDd: string, time12: string) {
  const t = normalizeTime12h(time12);
  const [, hourString, minuteString, ampm] = t.match(/(0?[1-9]|1[0-2]):([0-5]\d)\s?(AM|PM)/i)!;
  let h = parseInt(hourString, 10);
  const m = parseInt(minuteString, 10);
  let hour24 = h % 12 + (ampm.toUpperCase() === "PM" ? 12 : 0); // convert to 24 hour
  const [y, mon, d] = yyyyMmDd.split("-").map(Number);
  return new Date(y, mon - 1, d, hour24, m, 0, 0);
}

// Format a date as h:mm AM/PM
export function formatTime12h(dateLike: string | number | Date) {
  const d = new Date(dateLike);
  const hrs = d.getHours();
  const mins = d.getMinutes();
  const ap = hrs >= 12 ? "PM" : "AM";
  let h = hrs % 12; // convert to 12 hour
  if (h === 0) h = 12;
  return `${h}:${String(mins).padStart(2, "0")}${ap}`;
}

// Get weekday name from YYYY-MM-DD
export function weekdayName(yyyyMmDd: string) {
  const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return names[parseYmd(yyyyMmDd).getDay()]; // parseYmd -> Date -> getDay() 0-6
}

// Minutes duration between two Dates. Never negative
export function durationMinutes(a: Date, b: Date) {
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / 60000)); // milliseconds to minutes
}

// Milliseconds duration between two Dates. Never negative
export function durationMs(start: Date, end: Date) {
  return Math.max(0, end.getTime() - start.getTime());
}

// Get end Date by adding milliseconds to start Date
export function withEnd(start: Date, durationMs: number) {
  return new Date(start.getTime() + durationMs);
}

// Add days to a Date and return a new Date
export function addDays(d: Date, days: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}

// Convert weeks to days
export function weeksToDays(interval: number) {
  return (interval || 1) * 7;
}

// up to 3 colored dots for UI
// change colours later
export const DOTS = [{ color: "red" }, { color: "blue" }, { color: "#purple" }];
