export const getCurrentTimeOfDay = () => {
  const currentTime = new Date().getHours();
  if (currentTime >= 6 && currentTime < 12) {
    return "Morning";
  } else if (currentTime >= 12 && currentTime < 18) {
    return "Day";
  } else if (currentTime >= 18 && currentTime < 22) {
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
