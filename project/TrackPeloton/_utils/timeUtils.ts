import { SessionCardTime } from "@/components/SessionCard";

export const getCurrentTimeOfDay = () => {
  const currentTime = new Date().getHours();
  if (currentTime >= 6 && currentTime < 12) {
    return "Morning";
  } else if (currentTime >= 12 && currentTime < 18) {
    return "Day";
  } else if (currentTime >= 18 && currentTime < 21) {
    return "Evening";
  } else {
    return "Night";
  }
};

export const getCurrentTimeOfDayAMbool = (time: Date) => {
  if (time.getHours() >= 0 && time.getHours() < 12) {
    return true;
  } else {
    return false;
  }
};

export const getCurrentTimeOfDayAMString = (time: Date) => {
  if (time.getHours() >= 0 && time.getHours() < 12) {
    return "AM";
  } else {
    return "PM";
  }
};

export const timeConverter = (
  time: SessionCardTime,
  amPmFormat: boolean = true
) => {
  if (!time.startTime || !time.endTime) {
    throw new Error("Time Function: startTime and endTime must be defined");
  }

  const start = new Date(time.startTime);
  const end = new Date(time.endTime);
  if (start > end) {
    throw new Error("Time Function: startTime must be before endTime");
  }
    const fmt = (d: Date) =>
      d.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
        hour12: amPmFormat,
      });

  const diffMins = Math.round((end.getTime() - start.getTime()) / (1000 * 60));

  return `${fmt(start)} - ${fmt(end)} (${diffMins} mins)`;
};

const timeDifferenceInMinutes = (timeStart: Date, timeEnd: Date) => {
  /**
   * Getting time in milliseconds.
   * After that, comparing two intances of Date objects.
   * Dividing the result by 1000 to get seconds,
   * and by 60 to get minutes.
   * @returns minutes difference between two Date objects.
   */
  return (timeEnd.getTime() - timeStart.getTime()) / (1000 * 60);
};
const stringTimeBuilder = (
  time: SessionCardTime,
  amPmFormat: boolean = true
) => {
  let startHours = time.startTime.getHours();
  let startMinutes = time.startTime.getMinutes();
  let endHours = time.endTime.getHours();
  let endMinutes = time.endTime.getMinutes();

  if (amPmFormat) {
    return (
      /**
       * Description of ternary return statement for me in the future:
       * 1) It calls function and checks if time is morning or afternoon, after it build string accordingly, including edge case with 12 PM.
       * 2) It checks if minutes are less than 10, if its the case it adds 0 before.
       * 3) Does the same as case 1, but for end time hours.
       * 4) Does the same as case 2, but for end time minutes.
       */
      `${getCurrentTimeOfDayAMString(time.startTime) === "AM" ? startHours : startHours === 12 ? startHours : startHours - 12}:${startMinutes < 10 ? "0" + startMinutes : startMinutes} ${getCurrentTimeOfDayAMString(time.startTime)} - ${getCurrentTimeOfDayAMString(time.endTime) === "AM" ? endHours : endHours === 12 ? endHours : endHours - 12}:${endMinutes < 10 ? "0" + endMinutes : endMinutes} ${getCurrentTimeOfDayAMString(time.startTime)} (${Math.round(timeDifferenceInMinutes(time.startTime, time.endTime))} mins)`
    );
  } else {
    return (
      /**
       * Description of ternary return statement for me in the future:
       * 1) It just displays starting hour.
       * 2) It checks if minutes are less than 10, if its the case it adds 0 before, otherwise does not apply any changes.
       * 3) It just displays ending hour.
       * 4) Does the same as case 2, but for end time minutes.
       */
      `${startHours}:${startMinutes < 10 ? "0" + startMinutes : startMinutes} - ${endHours}:${endMinutes < 10 ? "0" + endMinutes : endHours} (${Math.round(timeDifferenceInMinutes(time.startTime, time.endTime))} mins)`
    );
  }
}; // end time of day (23:59:59.999) for a given YYYY-MM-DD date string

export function endOfDayYmd(yyyyMmDd: string) {
  const d = parseYmd(yyyyMmDd);
  d.setHours(23, 59, 59, 999);
  return d;
} // start time of day (00:00:00.000) for a given YYYY-MM-DD date string

export function startOfDayYmd(yyyyMmDd: string) {
  const d = parseYmd(yyyyMmDd);
  d.setHours(0, 0, 0, 0);
  return d;
} // get the last day of the month for a given YYYY-MM-DD date string

export function lastDayOfMonth(yyyyMmDd: string) {
  const [y, m] = yyyyMmDd.split("-").map(Number);
  return new Date(y, m, 0, 23, 59, 59, 999); // day 0 of next month is last day of current month
} // get the first day of the month for a given YYYY-MM-DD date string

export function firstDayOfMonth(yyyyMmDd: string) {
  const [y, m] = yyyyMmDd.split("-").map(Number);
  return new Date(y, m - 1, 1);
} // convert a Date object to a YYYY-MM-DD string in local time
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
} // get the full weekday name (e.g., "Monday") for a given Date object
// undefined for the first argument uses the device locale

export function weekdayName(d: Date) {
  return d.toLocaleDateString(undefined, { weekday: "long" });
}
