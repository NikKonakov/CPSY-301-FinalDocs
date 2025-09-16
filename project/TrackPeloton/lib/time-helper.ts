export const DOTS = [{ color: "#F59E0B" }, { color: "#3B82F6" }, { color: "#FF6B6B" }];

// get the full weekday name (e.g., "Monday") for a given Date object
// undefined for the first argument uses the device locale
export function weekdayName(d: Date) {
return d.toLocaleDateString(undefined, { weekday: "long" });
}