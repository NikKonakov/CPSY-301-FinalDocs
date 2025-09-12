import { SessionCardTime } from "@/components/SessionCard";

export const getCurrentTimeOfDay = () => {
  const currentTime = new Date().getHours();
  if (currentTime >= 6 && currentTime < 12) {
    return "Morning";
  } else if (currentTime >= 12 && currentTime < 18) {
    return "Day";
  } else if (currentTime >= 18 && currentTime < 21) {
    return "Evening";
  } else if (currentTime >= 21 && currentTime < 6) {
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
  if (time.startTime > time.endTime) {
    throw new Error("Time Function: startTime must be before endTime");
  }
  if (time.startTime != null && time.endTime != null) {
    return stringTimeBuilder(time, amPmFormat);
  } else {
    throw new Error("Time Function: startTime and endTime must be defined");
  }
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
      `${getCurrentTimeOfDayAMString(time.startTime) === "AM" ? startHours : startHours === 12 ? startHours : startHours - 12}:${startMinutes < 10 ? "0" + startMinutes : startMinutes} ${getCurrentTimeOfDayAMString(time.startTime)} - ${getCurrentTimeOfDayAMString(time.endTime) === "AM" ? endHours : endHours === 12 ? endHours : endHours - 12}:${endMinutes < 10 ? "0" + endMinutes : endMinutes} ${getCurrentTimeOfDayAMString(time.startTime)} (${timeDifferenceInMinutes(time.startTime, time.endTime)} mins)`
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
      `${startHours}:${startMinutes < 10 ? "0" + startMinutes : startMinutes} - ${endHours}:${endMinutes < 10 ? "0" + endMinutes : endHours} (${timeDifferenceInMinutes(time.startTime, time.endTime)} mins)`
    );
  }
};
