// Reference: https://docs.expo.dev/versions/latest/sdk/calendar/
export type CalendarDate = {
  dateString: string; // YYYY-MM-DD
  day: number;
  month: number;
  year: number;
  timestamp: number;
};
export type CoachTeam = {
  id: string;
  name: string;
  color?: string;
  description?: string;
};

export type DaySession = {
  id: string;
  title: string;
  teamId: string;
  teamName: string;
  teamColor?: string;
  startAt: Date;
  endAt: Date;
  location?: string;
  coachNote?: string;
};

export type MonthDotMap = Record<
  string, // "YYYY-MM-DD"
  { dots: { key: string; color: string }[] }
>;
