/* eslint-disable import/no-duplicates */
import {
  firstDayOfMonth,
  lastDayOfMonth,
  startOfDayYmd,
  toLocalYmd,
} from '@/_utils/timeUtils';
import type { MonthDotMap, DaySession } from '@/types/calendarTypes';
import type { Team } from '@/types/teamsTypes';
import type { FirebaseReturnedDocument } from '@/types/dbTypes';
import {
  getTeamSessionsForTeamsInMonth,
  getTeamSessionsForTeamsOnDay,
} from '@/firebase/firestoreFunctions';

/**
 * Builds a per-day dot map for a given month indicating which days have sessions.
 *
 * Fetches sessions for the supplied teams between the first and last day of the month,
 * then aggregates dot colors per day (up to MAX_DOTS). Team color priority:
 * explicit team color → session.teamColor → fallback "#468189".
 *
 * @param {(Team & FirebaseReturnedDocument)[]} teams - Teams to include.
 * @param {string} yyyyMmDd - Any date within the target month (format: YYYY-MM-DD).
 * @returns {Promise<MonthDotMap>} A map keyed by YYYY-MM-DD with dot color entries.
 *
 * @example
 * const dots = await buildMonthDotsShared(teams, "2025-10-01");
 * // dots["2025-10-12"]?.dots -> [{ key: "2025-10-12-0", color: "#ff0000" }, ...]
 */
export async function buildMonthDotsShared(
  teams: (Team & FirebaseReturnedDocument)[],
  yyyyMmDd: string
): Promise<MonthDotMap> {
  if (!teams.length) return {};
  const start = firstDayOfMonth(yyyyMmDd);
  const end = lastDayOfMonth(yyyyMmDd);

  const teamIds = teams.map((t) => t.id);
  const teamColor = Object.fromEntries(
    teams.map((t) => [t.id, t.color || '#468189'])
  );

  const rows = await getTeamSessionsForTeamsInMonth(teamIds, start, end);

  const perDayColors = new Map<string, string[]>();
  const MAX_DOTS = 5;

  rows.forEach((row) => {
    const d = row.startAt?.toDate?.();
    if (!d) return;
    const ymd = toLocalYmd(d);
    const color = teamColor[row.teamId] ?? row.teamColor ?? '#468189';
    if (!perDayColors.has(ymd)) perDayColors.set(ymd, []);
    perDayColors.get(ymd)!.push(color);
  });

  const out: MonthDotMap = {};
  perDayColors.forEach((colors, ymd) => {
    out[ymd] = {
      dots: colors
        .slice(0, MAX_DOTS)
        .map((color, i) => ({ key: `${ymd}-${i}`, color })),
    };
  });
  return out;
}

/**
 * Loads all team sessions for a specific day and returns them as normalized view models.
 *
 * Determines the start/end time window for the provided date (local midnight to +24h),
 * fetches sessions for the given teams, resolves team name/color fallbacks, converts
 * Firestore Timestamps to JS Dates, and returns items sorted by start time.
 *
 * Fallbacks:
 * - teamName: row.teamName → teamById[row.teamId]?.name → "No Team"
 * - teamColor: teamById[row.teamId]?.color → row.teamColor
 *
 * @param {(Team & FirebaseReturnedDocument)[]} teams - Teams to include.
 * @param {string} yyyyMmDd - Target day (format: YYYY-MM-DD, local time).
 * @returns {Promise<DaySession[]>} Sorted list of sessions for the day.
 *
 * @example
 * const sessions = await loadDaySessionsShared(teams, "2025-10-12");
 * // sessions[0] -> { id, title, teamId, teamName, teamColor, startAt: Date, endAt: Date, ... }
 */
export async function loadDaySessionsShared(
  teams: (Team & FirebaseReturnedDocument)[],
  yyyyMmDd: string
): Promise<DaySession[]> {
  if (!teams.length) return [];
  const s = startOfDayYmd(yyyyMmDd);
  const e = new Date(s.getTime() + 86400000);

  const teamIds = teams.map((t) => t.id);
  const teamById = Object.fromEntries(teams.map((t) => [t.id, t]));

  const rows = await getTeamSessionsForTeamsOnDay(teamIds, s, e);

  const out: DaySession[] = rows.map((row) => ({
    id: row.id,
    title: row.title,
    teamId: row.teamId,
    teamName: row.teamName || teamById[row.teamId]?.name || 'No Team',
    teamColor: teamById[row.teamId]?.color || row.teamColor,
    startAt: row.startAt.toDate(),
    endAt: row.endAt.toDate(),
    location: row.location,
    coachNote: row.coachNote,
  }));

  out.sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
  return out;
}
