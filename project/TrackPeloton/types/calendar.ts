// Reference: https://docs.expo.dev/versions/latest/sdk/calendar/
export type CalendarDate = {
  dateString: string; // YYYY-MM-DD
  day: number;
  month: number;
  year: number;
  timestamp: number;
};
export type CoachTeam = { id: string; name: string; color?: string ; description?: string };
