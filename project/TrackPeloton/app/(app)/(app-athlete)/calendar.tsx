import {
  firstDayOfMonth,
  lastDayOfMonth,
  parseYmd,
  startOfDayYmd,
  toLocalYmd,
} from "@/_utils/timeUtils";

import { useSession } from "@/context/authContext";
import {
  getTeamSessionsForTeamsInMonth,
  getTeamSessionsForTeamsOnDay,
  getTeamsForMember,
} from "@/firebase/firestoreFunctions";
import styles from "@/styles/calendar.styles";
import type { FirebaseAthleteUser, FirebaseAuthUser } from "@/types/authTypes";
import { DaySession, MonthDotMap } from "@/types/calendarTypes";
import type { FirebaseReturnedDocument } from "@/types/dbTypes";
import type { Team } from "@/types/teamsTypes";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { Calendar as MyCalendar } from "react-native-calendars";
import { useTheme } from "@/context/themeContext";

// Load all teams for a given athlete
export async function loadAthleteTeams(
  athlete: FirebaseAthleteUser & FirebaseReturnedDocument
): Promise<Team[]> {
  return getTeamsForMember(athlete.id);
}

// Build month dots for calendar based on team sessions
export async function buildMonthDots(
  teams: (Team & FirebaseReturnedDocument)[],
  yyyyMmDd: string
): Promise<MonthDotMap> {
  if (!teams.length) return {};
  const start = firstDayOfMonth(yyyyMmDd);
  const end = lastDayOfMonth(yyyyMmDd);

  const teamIds = teams.map((t) => t.id);
  const teamColor = Object.fromEntries(
    teams.map((t) => [t.id, t.color || "#468189"])
  ); // Array -> Object

  // fetch all team session docs for these teams within the month range
  const rows = await getTeamSessionsForTeamsInMonth(teamIds, start, end);

  const perDayColors = new Map<string, string[]>();
  const MAX_DOTS = 5; // UI constraint

  // for each session, assign its team color to the corresponding day
  rows.forEach((row) => {
    const d = row.startAt?.toDate?.();
    if (!d) return; // skip if no startAt date
    const ymd = toLocalYmd(d);
    const color = teamColor[row.teamId] ?? row.teamColor ?? "#468189"; // team color -> session color -> default
    // if the date key doesn't exist, initialize with empty array
    // then append the current session's color to that date's color list
    if (!perDayColors.has(ymd)) perDayColors.set(ymd, []);
    perDayColors.get(ymd)!.push(color); // key is guaranteed to exist. Initialized above.
  });

  const out: MonthDotMap = {};
  perDayColors.forEach((colors, ymd) => {
    // giving each dot a unique key by combining date and index
    const dots = colors.slice(0, MAX_DOTS).map((color, i) => ({
      key: `${ymd}-${i}`,
      color,
    }));
    out[ymd] = { dots };
  });
  // Final map: { "YYYY-MM-DD": { dots: [ { key: string, color: string }, ... ] }, ... }
  return out;
}

export async function loadDaySessions(
  teams: (Team & FirebaseReturnedDocument)[],
  yyyyMmDd: string
): Promise<DaySession[]> {
  if (!teams.length) return [];
  const s = startOfDayYmd(yyyyMmDd);
  const e = new Date(startOfDayYmd(yyyyMmDd).getTime() + 86400000); // start of next day for exclusive end boundary

  const teamIds = teams.map((t) => t.id);
  const teamById = Object.fromEntries(teams.map((t) => [t.id, t]));

  // fetch all team session docs for these teams on the day
  const rows = await getTeamSessionsForTeamsOnDay(teamIds, s, e);

  const out: DaySession[] = rows.map((row) => ({
    id: row.id,
    title: row.title,
    teamId: row.teamId,
    teamName: row.teamName || teamById[row.teamId]?.name || "No Team",
    teamColor: teamById[row.teamId]?.color || row.teamColor,
    startAt: row.startAt.toDate(),
    endAt: row.endAt.toDate(),
    location: row.location,
    coachNote: row.coachNote,
  }));

  // list sessions in ascending order by start time
  out.sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
  return out;
}

export default function AthleteCalendarScreen() {
  const TODAY = toLocalYmd(new Date());

  const { userData } = useSession() as {
    userData: FirebaseAuthUser[] | FirebaseAuthUser | undefined;
  };
  const sessionUserBase = Array.isArray(userData) ? userData[0] : userData;
  const sessionUser =
    sessionUserBase?.role === "athlete"
      ? (sessionUserBase as FirebaseAthleteUser & FirebaseReturnedDocument)
      : undefined;

  const [selectedDate, setSelectedDate] = useState(TODAY);
  const [visibleMonth, setVisibleMonth] = useState(TODAY);
  const [markedDots, setMarkedDots] = useState<
    Record<string, { dots: { key: string; color: string }[] }>
  >({});
  const [sessions, setSessions] = useState<DaySession[]>([]);
  const [teams, setTeams] = useState<(Team & FirebaseReturnedDocument)[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const primaryTeam = teams[0] || null;
  const badgeLabel = !teams.length
    ? "No team"
    : teams.length === 1
      ? (primaryTeam?.name ?? "My Team")
      : `${primaryTeam?.name ?? "My Team"} +${teams.length - 1}`;

  const badgeColor = primaryTeam?.color ?? "#468189";

  const { theme } = useTheme();
  const isDark = theme === "dark";

  // initial load
  useEffect(() => {
    let cancelled = false;

    (async () => {
      // If user session data is not yet loaded, show loading state and clear any previous error
      if (!sessionUserBase) {
        setLoading(true);
        setErr(null);
        return;
      }

      // If user is not an athlete, show error
      if (sessionUserBase.role !== "athlete") {
        setErr("Not an athlete");
        setLoading(false);
        setTeams([]);
        setSessions([]);
        setMarkedDots({});
        return;
      }

      try {
        setLoading(true);
        setErr(null);

        // Load teams
        const ts = await loadAthleteTeams(
          sessionUser as FirebaseAthleteUser & FirebaseReturnedDocument
        );
        if (cancelled) return;
        setTeams(ts);

        // Build calendar dots + load today's sessions
        const dots = await buildMonthDots(ts, visibleMonth);
        if (cancelled) return;
        setMarkedDots(dots);

        const dayList = await loadDaySessions(ts, selectedDate);
        if (cancelled) return;
        setSessions(dayList);
      } catch (e: any) {
        if (!cancelled) setErr(e?.message ?? String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // dependencies: sessionUserBase changes (login/logout or role change)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionUserBase?.id, sessionUserBase?.role]);

  // update month dots when teams or visible month changes
  useEffect(() => {
    (async () => {
      if (!teams.length) return;
      const dots = await buildMonthDots(teams, visibleMonth);
      setMarkedDots(dots);
    })();
  }, [teams, visibleMonth]);

  const onMonthChange = async (m: { dateString: string }) => {
    setVisibleMonth(m.dateString);
    if (!teams.length) return;
    const dots = await buildMonthDots(teams, m.dateString);
    setMarkedDots(dots);
  };

  const onDayPress = async (d: { dateString: string }) => {
    setSelectedDate(d.dateString);
    if (!teams.length) return;
    const items = await loadDaySessions(teams, d.dateString);
    setSessions(items);

    const dots = await buildMonthDots(teams, visibleMonth);
    setMarkedDots({
      ...dots,
      [d.dateString]: {
        ...(dots[d.dateString] || {}),
        dots: dots[d.dateString]?.dots ?? [],
      },
    });
  };

  return (
    <View
      style={[
        styles.container,
        isDark && { backgroundColor: "#020617" },
      ]}
    >
      <View className="flex-row items-center justify-between">
        <Text
          style={[styles.screenTitle, isDark && { color: "#f9fafb" }]}
        >
          Calendar
        </Text>
        <View
          style={[
            styles.teamBadgeContainer,
            { backgroundColor: badgeColor },
          ]}
        >
          <Text
            style={[
              styles.teamBadgeText,
              isDark && { color: "#f9fafb" },
            ]}
          >
            {badgeLabel}
          </Text>
        </View>
      </View>

      <MyCalendar
        style={{ backgroundColor: isDark ? "#020617" : "#ffffff" }}
        key={`${visibleMonth}-${theme}`}
        current={selectedDate}
        onDayPress={onDayPress}
        onMonthChange={onMonthChange}
        markingType="multi-dot"
        markedDates={{
          ...Object.fromEntries(
            Object.entries(markedDots).map(([k, v]) => [
              k,
              { marked: true, dots: v.dots },
            ])
          ),
          [toLocalYmd(new Date())]: {
            ...((markedDots[toLocalYmd(new Date())] as any) || {}),
            selected: true,
            selectedColor: isDark ? "#0f172a" : "#468189",
            selectedTextColor: "#ffffff",
          },
          [selectedDate]: {
            ...((markedDots[selectedDate] as any) || {}),
            selected: true,
            selectedColor: isDark ? "#1e293b" : "#a9cacf",
            selectedTextColor: isDark ? "#e5e7eb" : "#031926",
          },
        }}
        enableSwipeMonths
        theme={{
          backgroundColor: isDark ? "#020617" : "#ffffff",
          calendarBackground: isDark ? "#020617" : "#ffffff",
          arrowColor: isDark ? "#e5e7eb" : "#468189",
          monthTextColor: isDark ? "#e5e7eb" : "#031926",
          textDayFontWeight: "500",
          textDayStyle: { color: isDark ? "#e5e7eb" : "#031926" },
        }}
      />

      <View style={{ marginTop: 12 }}>
        <Text
          style={[styles.dayHeader, isDark && { color: "#e5e7eb" }]}
        >
          {parseYmd(selectedDate).toLocaleDateString(undefined, {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
          {sessions.length
            ? ` • ${sessions.length} session${sessions.length > 1 ? "s" : ""}`
            : ""}
        </Text>

        {err ? (
          <View
            style={[
              styles.dayCard,
              isDark && {
                backgroundColor: "#020617",
                borderColor: "#1f2937",
              },
            ]}
          >
            <Text style={{ color: isDark ? "#fecaca" : "#c00" }}>
              {err}
            </Text>
          </View>
        ) : loading ? (
          <View
            style={[
              styles.dayCard,
              isDark && {
                backgroundColor: "#020617",
                borderColor: "#1f2937",
              },
            ]}
          >
            <Text style={isDark ? { color: "#e5e7eb" } : undefined}>
              Loading…
            </Text>
          </View>
        ) : !teams.length ? (
          <View
            style={[
              styles.dayCard,
              isDark && {
                backgroundColor: "#020617",
                borderColor: "#1f2937",
              },
            ]}
          >
            <Text style={{ color: isDark ? "#e5e7eb" : "#031926" }}>
              No teams assigned
            </Text>
          </View>
        ) : sessions.length ? (
          <ScrollView
            style={{ maxHeight: 360 }}
            contentContainerStyle={{ paddingBottom: 8 }}
          >
            {sessions.map((s) => (
              <View
                key={s.id}
                style={[
                  styles.dayCard,
                  isDark && {
                    backgroundColor: "#020617",
                    borderColor: "#1f2937",
                  },
                ]}
              >
                <View style={[styles.cardRow, styles.rowFix]}>
                  <Text
                    style={[
                      styles.textFix,
                      { fontWeight: "600", fontSize: 18, marginBottom: 4 },
                      isDark && { color: "#e5e7eb" },
                    ]}
                  >
                    {s.title}
                  </Text>
                </View>

                <View style={[styles.cardRow, styles.rowFix]}>
                  <MaterialCommunityIcons
                    name="account-group"
                    size={14}
                    color={s.teamColor ?? (isDark ? "#bfdbfe" : "#031926")}
                    style={styles.iconFix}
                  />
                  <Text
                    style={[
                      styles.textFix,
                      isDark && { color: "#e5e7eb" },
                    ]}
                  >
                    {s.teamName}
                  </Text>
                </View>

                <View style={[styles.cardRow, styles.rowFix]}>
                  <MaterialCommunityIcons
                    name="clock-time-four-outline"
                    size={14}
                    color={isDark ? "#e5e7eb" : "#031926"}
                    style={styles.iconFix}
                  />
                  <Text style={isDark ? { color: "#e5e7eb" } : undefined}>
                    {s.startAt.toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    })}{" "}
                    -{" "}
                    {s.endAt.toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </Text>
                </View>

                {!!s.location && (
                  <View style={[styles.cardRow, styles.rowFix]}>
                    <MaterialCommunityIcons
                      name="map-marker"
                      size={14}
                      color={isDark ? "#e5e7eb" : "#031926"}
                      style={styles.iconFix}
                    />
                    <Text
                      style={[
                        styles.textFix,
                        styles.textPadRight40,
                        isDark && { color: "#e5e7eb" },
                      ]}
                    >
                      {s.location}
                    </Text>
                  </View>
                )}

                {!!s.coachNote && (
                  <View style={[styles.cardRow, styles.rowFix]}>
                    <MaterialCommunityIcons
                      name="note-text-outline"
                      size={14}
                      color={isDark ? "#e5e7eb" : "#031926"}
                      style={styles.iconFix}
                    />
                    <Text
                      style={[
                        styles.textFix,
                        styles.textPadRight40,
                        isDark && { color: "#e5e7eb" },
                      ]}
                    >
                      {s.coachNote}
                    </Text>
                  </View>
                )}
              </View>
            ))}
          </ScrollView>
        ) : (
          <View
            style={[
              styles.dayCard,
              isDark && {
                backgroundColor: "#020617",
                borderColor: "#1f2937",
              },
            ]}
          >
            <Text style={{ color: isDark ? "#e5e7eb" : "#031926" }}>
              No sessions
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}