/**
 * @fileoverview Coach Calendar Screen - Session scheduling and device calendar integration
 *
 * Features:
 * - Visual monthly calendar with session indicators
 * - Create/edit/delete training sessions for teams
 * - Two-way sync with device calendar (expo-calendar)
 * - Real-time Firestore integration for team sessions
 * - Team selection via chip-based UI
 * - Date/time pickers for session scheduling
 * - Duration and route selection
 *
 * Firestore Collections:
 * - `teamSessions`: Stores all training session documents
 * - `teams`: Team information for session assignment
 *
 * Device Calendar Integration:
 * - Creates events in device calendar with coaching metadata
 * - Stores eventId for bidirectional sync
 * - Updates/deletes device events when sessions change
 *
 * TODO: Extract TeamChips component to separate file for reusability
 * TODO: Move helper functions (diffMinutes, ymdFromDate) to utilities
 */

import {
  endOfDayYmd,
  firstDayOfMonth,
  lastDayOfMonth,
  parseYmd,
  startOfDayYmd,
  toLocalYmd,
  weekdayName,
} from "@/_utils/timeUtils";

import styles from "@/styles/calendar.styles";
import { CalendarDate, CoachTeam } from "@/types/calendarTypes";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import * as DeviceCalendar from "expo-calendar";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Calendar as MyCalendar } from "react-native-calendars";

import { addDocument, DB, getDocuments } from "@/firebase/firestoreFunctions";
import { FirebaseTeamSessionDoc } from "@/types/dbTypes";
import type { TeamSession } from "@/types/teamsTypes";
import {
  collection,
  doc,
  FirebaseFirestoreTypes,
  getDocs,
  limit,
  orderBy,
  query,
  Timestamp,
  where,
  writeBatch,
} from "@react-native-firebase/firestore";

// === CONSTANTS ===

/** Time constants in milliseconds */
const ONE_MINUTE = 60 * 1000;
const ONE_HOUR = 60 * ONE_MINUTE;

/** Firestore collection names */
const TEAM_SESSIONS_NAME = "teamSessions";
const TEAMS = "teams";

// === HELPER FUNCTIONS ===
// TODO: Move to @/_utils/timeUtils for reusability

/**
 * Convert Date object to YYYY-MM-DD string in local timezone
 * @param {Date} d - Date to convert
 * @returns {string} Date string in YYYY-MM-DD format
 */
const ymdFromDate = (d: Date) => toLocalYmd(d);

/**
 * Calculate the difference in minutes between two Date objects
 * @param {Date} a - Start date
 * @param {Date} b - End date
 * @returns {number} Number of minutes between a and b (0 if b <= a)
 */
function diffMinutes(a: Date, b: Date): number {
  const diffMs = b.getTime() - a.getTime();
  if (diffMs <= 0) return 0;
  return Math.round(diffMs / ONE_MINUTE);
}

// === COMPONENTS ===

/**
 * TeamChips - Chip-based team selector component
 *
 * Renders a horizontal row of selectable team chips with visual feedback.
 * Displays loading state and error messages.
 *
 * TODO: Extract to separate component file for reusability across coach screens
 *
 * @param {Object} props
 * @param {Array} props.teams - Array of team objects with id, name, and optional color
 * @param {string|null} props.value - Currently selected team id
 * @param {(next: string) => void} props.onChange - Callback when selection changes
 * @param {boolean} [props.loading] - Loading state indicator
 * @param {string|null} [props.error] - Error message to display
 * @returns {JSX.Element} Team selection chip row
 */
function TeamChips({
  teams,
  value,
  onChange,
  loading,
  error,
}: {
  teams: { id: string; name: string; color?: string; description?: string }[];
  value: string | null;
  onChange: (next: string) => void;
  loading?: boolean;
  error?: string | null;
}) {
  return (
    <View style={{ marginTop: 10 }}>
      {/* Label + state */}
      <View
        style={[styles.inputRow, { alignItems: "center", marginBottom: 6 }]}
      >
        <View
          style={{ width: 110, flexDirection: "row", alignItems: "center" }}
        >
          <MaterialCommunityIcons
            name="account-group"
            size={18}
            color="#031926"
            style={{ marginRight: 4 }}
          />
          <Text style={styles.label}>Select Team</Text>
        </View>

        {loading ? (
          <Text style={{ color: "#888" }}>Loading…</Text>
        ) : error ? (
          <Text style={{ color: "#c00" }}>Failed: {error}</Text>
        ) : null}
      </View>

      {/* Chips row */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 2 }}
      >
        <View style={{ flexDirection: "row", gap: 8 }}>
          {teams.map((t) => {
            const active = t.id === value;
            return (
              <TouchableOpacity
                key={t.id}
                onPress={() => onChange(t.id)}
                activeOpacity={0.9}
                style={[
                  styles.repeatToggle,
                  active ? styles.repeatToggleOn : styles.repeatToggleOff,
                  { flexDirection: "row", alignItems: "center" },
                ]}
              >
                {/* Team-colored dot */}
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    marginRight: 6,
                    backgroundColor: t.color ?? "#468189",
                  }}
                />
                <Text
                  style={
                    active
                      ? styles.repeatToggleTextOn
                      : styles.repeatToggleTextOff
                  }
                >
                  {t.name}
                </Text>
              </TouchableOpacity>
            );
          })}
          {teams.length === 0 && !loading && !error && (
            <View style={[styles.repeatToggle, styles.repeatToggleOff]}>
              <Text style={styles.repeatToggleTextOff}>No teams</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/**
 * CalendarScreen - Main calendar component for session scheduling
 *
 * Manages:
 * - Monthly calendar view with session indicators
 * - Session creation/editing modal
 * - Device calendar synchronization
 * - Real-time Firestore updates
 * - Team selection and session filtering
 *
 * Features:
 * - Two-way sync between device calendar and Firestore
 * - Visual indicators (dots) for sessions on calendar
 * - Date/time pickers for session scheduling
 * - Team-based session management
 * - Support for URL parameters (focusEventId, focusDate)
 *
 * @returns {JSX.Element} Calendar screen with session management
 */
export default function CalendarScreen() {
  const TODAY = toLocalYmd(new Date());

  // === TEAM STATE ===
  /** List of teams this coach manages */
  const [coachTeams, setCoachTeams] = useState<CoachTeam[]>([]);
  /** Currently selected team for new sessions */
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  /** Loading state for team data fetch */
  const [loadingTeams, setLoadingTeams] = useState(false);
  /** Error message from team loading */
  const [teamLoadError, setTeamLoadError] = useState<string | null>(null);
  /** Lookup map of team metadata for sessions */
  const [sessionTeams, setSessionTeams] = useState<
    Record<string, { name: string; color?: string }>
  >({});

  /** Memoized team name lookup by ID */
  const nameById = React.useMemo(
    () => Object.fromEntries(coachTeams.map((t) => [t.id, t.name])),
    [coachTeams]
  );

  /** Memoized team color lookup by ID (with default fallback) */
  const teamColorById = React.useMemo(
    () =>
      Object.fromEntries(coachTeams.map((t) => [t.id, t.color ?? "#468189"])),
    [coachTeams]
  );

  /** Memoized color lookup (without fallback) */
  const colorById = React.useMemo(
    () => Object.fromEntries(coachTeams.map((t) => [t.id, t.color])),
    [coachTeams]
  );

  // === CALENDAR STATE ===
  /** Device calendar ID for syncing events */
  const [calendarId, setCalendarId] = useState<string | null>(null);
  /** Currently selected date in YYYY-MM-DD format */
  const [selectedDate, setSelectedDate] = useState<string>(TODAY);
  /** Whether a date is actively selected */
  const [hasSelection, setHasSelection] = useState(false);
  /** Currently visible month in YYYY-MM-DD format */
  const [visibleMonth, setVisibleMonth] = useState<string>(TODAY);
  /** Marked dates object for calendar indicators/dots */
  const [marked, setMarked] = useState<Record<string, any>>({});
  /** Events scheduled on the selected date */
  const [eventsForDay, setEventsForDay] = useState<DeviceCalendar.Event[]>([]);
  /** List of all device calendar IDs */
  const [deviceCalendarIds, setDeviceCalendarIds] = useState<string[]>([]);

  /** URL parameter for focusing on specific event */
  const { focusEventId } = useLocalSearchParams<{ focusEventId?: string }>();

  // === MODAL/EDIT STATE ===
  /** Whether the session modal is open */
  const [open, setOpen] = useState(false);
  /** Whether editing existing session (vs creating new) */
  const [isEditing, setIsEditing] = useState(false);
  /** Device calendar event ID being edited */
  const [editingEventId, setEditingEventId] = useState<string | null>(null);

  const [draftDate, setDraftDate] = useState<string>(TODAY);
  // === SESSION FORM STATE ===
  /** Session title/name */
  const [title, setTitle] = useState("");
  /** Session start date and time */
  const [startTime, setStartTime] = useState<Date>(new Date());
  /** Session end date and time (default: 1 hour after start) */
  const [endTime, setEndTime] = useState<Date>(new Date(Date.now() + ONE_HOUR));
  /** Session location/route name */
  const [location, setLocation] = useState("");
  /** Additional session notes */
  const [notes, setNotes] = useState("");
  /** Show success banner after save */
  const [savedBanner, setSavedBanner] = useState(false);

  /** URL parameter for focusing on specific date */
  const { focusDate } = useLocalSearchParams<{ focusDate?: string }>();

  // === EFFECTS ===

  /**
   * Initialize device calendar on mount
   * - Requests calendar permissions
   * - Selects first writable calendar
   * - Loads team data
   * - Refreshes calendar indicators
   */
  useEffect(() => {
    async function initCalendar() {
      // Check if device calendar is available
      const available = await DeviceCalendar.isAvailableAsync();
      if (!available) {
        Alert.alert("Calendar not available on this device.");
        return;
      }

      // Request calendar permissions
      const { status } = await DeviceCalendar.requestCalendarPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Calendar permission was not granted.");
        return;
      }

      // Get available calendars
      const calendars = await DeviceCalendar.getCalendarsAsync(
        DeviceCalendar.EntityTypes.EVENT
      );
      if (!calendars || calendars.length === 0) {
        Alert.alert("No calendars found.");
        return;
      }

      // Select first writable calendar (or first available)
      const writable = calendars.filter((c) => c.allowsModifications);
      const chosen = writable[0]?.id || calendars[0].id;
      setCalendarId(chosen);

      // Store all calendar IDs for reference
      setDeviceCalendarIds(calendars.map((c) => c.id));

      // Load team data
      try {
        await loadAllTeams();
      } catch {}

      // Initial calendar data refresh
      await refreshMonthDots(chosen, visibleMonth, selectedDate, hasSelection);
      await refreshDayList(selectedDate);
    }
    initCalendar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Refresh calendar dots when calendar ID or teams change
   * Updates visual indicators for sessions on calendar
   */
  useEffect(() => {
    if (!calendarId) return;
    (async () => {
      await refreshMonthDots(
        calendarId,
        visibleMonth,
        selectedDate,
        hasSelection
      );
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calendarId, coachTeams]);

  /**
   * Reload teams when modal opens
   * Ensures team list is up-to-date when creating/editing sessions
   */
  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        setTeamLoadError(null);
        setLoadingTeams(true);
        await loadAllTeams();
      } catch (e: any) {
        console.error("[teams] load error", e);
        setTeamLoadError(e?.message ?? String(e));
      } finally {
        setLoadingTeams(false);
      }
    })();
  }, [open]);

  /**
   * Handle focusDate URL parameter
   * Navigates to specific date when provided via route params
   */
  useEffect(() => {
    (async () => {
      if (!calendarId || !focusDate) return;

      // Parse and validate date
      const d = new Date(String(focusDate));
      if (isNaN(d.getTime())) return;

      // Set selected date and refresh calendar
      const ymd = toLocalYmd(d);
      setSelectedDate(ymd);
      setHasSelection(true);
      await refreshDayList(ymd);
      await refreshMonthDots(calendarId, ymd, ymd, true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calendarId, focusDate]);

  // === HELPER FUNCTIONS ===

  /**
   * Load all teams for the coach from Firestore
   * Updates coachTeams state and selects first team if none selected
   *
   * @returns {Promise<void>}
   */
  async function loadAllTeams() {
    try {
      setLoadingTeams(true);

      const teams = await getDocuments<CoachTeam>("teams");

      setCoachTeams(teams);
      // Auto-select first team if none selected
      setSelectedTeamId((prev) => prev ?? teams[0]?.id ?? null);
    } catch (e) {
      console.warn("[teams] load error", e);
      setCoachTeams([]);
    } finally {
      setLoadingTeams(false);
    }
  }

  /**
   * Handle focusEventId URL parameter
   * Finds session by eventId and navigates calendar to that date
   */
  useEffect(() => {
    (async () => {
      if (!focusEventId) return;

      // Query Firestore for session with matching eventId
      const q = query(
        collection(DB, TEAM_SESSIONS_NAME),
        where("eventId", "==", String(focusEventId)),
        limit(1)
      ) as FirebaseFirestoreTypes.Query<TeamSession>;

      const [doc] = await getDocuments<TeamSession>(TEAM_SESSIONS_NAME, q);

      // Extract session start date
      const startAt: Date | null = (doc as any)?.startAt?.toDate?.() ?? null;

      if (!startAt) return;

      // Navigate calendar to session date
      const ymd = ymdFromDate(startAt);
      setSelectedDate(ymd);
      setHasSelection?.(true);

      if (calendarId) {
        await refreshDayList(ymd);
        await refreshMonthDots(calendarId, ymd, ymd, true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusEventId, calendarId]);

  /**
   * Refresh calendar dots for the visible month
   *
   * Queries Firestore for sessions in the month and creates visual indicators:
   * - Colored dots for each team (up to 5 teams per day)
   * - Selected date highlighting
   * - Team colors from coachTeams state
   *
   * @param {string} calId - Device calendar ID (unused in current implementation)
   * @param {string} yyyyMmDd - Date in month to display (YYYY-MM-DD)
   * @param {string} [highlightedDate] - Optional date to highlight
   * @param {boolean} [selectedOn] - Whether selection is active
   * @returns {Promise<void>}
   */
  async function refreshMonthDots(
    calId: string,
    yyyyMmDd: string,
    highlightedDate?: string,
    selectedOn?: boolean
  ) {
    try {
      // Get month boundaries
      const start = firstDayOfMonth(yyyyMmDd);
      const end = lastDayOfMonth(yyyyMmDd);

      // Query Firestore for sessions in this month
      const q = query(
        collection(DB, TEAM_SESSIONS_NAME),
        where("startAt", ">=", Timestamp.fromDate(start)),
        where("startAt", "<=", Timestamp.fromDate(end)),
        orderBy("startAt", "asc")
      );

      const snap = await getDocs(q);

      // Build map of dates -> teams with sessions
      const dayDots = new Map<string, Map<string, true>>();
      snap.forEach((docx: FirebaseFirestoreTypes.QueryDocumentSnapshot) => {
        const data = docx.data() as any;
        const teamId = data.teamId as string | undefined;
        const startAt: Date | undefined = data.startAt?.toDate?.();
        if (!teamId || !startAt) return;

        const day = toLocalYmd(startAt);
        if (!dayDots.has(day)) dayDots.set(day, new Map());
        dayDots.get(day)!.set(teamId, true);
      });

      // Convert to react-native-calendars format
      const newMarked: Record<string, any> = {};
      dayDots.forEach((teamsSet, day) => {
        // Create colored dot for each team (max 5)
        const dots = Array.from(teamsSet.keys())
          .slice(0, 5)
          .map((teamId) => ({
            key: teamId,
            color: teamColorById[teamId] ?? "#468189",
          }));
        newMarked[day] = { marked: dots.length > 0, dots };
      });

      // Add selected date highlighting
      const on = selectedOn ?? hasSelection;
      const sel = on
        ? (highlightedDate ?? selectedDate)
        : toLocalYmd(new Date());
      if (sel) {
        newMarked[sel] = {
          ...(newMarked[sel] || {}),
          selected: true,
          selectedColor: "#468189",
          selectedTextColor: "#ffffff",
        };
      }

      setMarked(newMarked);
    } catch (e: any) {
      console.log("[refreshMonthDots] skip dots:", e?.code, e?.message);
    }
  }

  // Events for selected day (device calendar)
  /**
   * Loads events for a specific day from device calendar and Firestore.
   * @param {string} yyyyMmDd - Date in YYYY-MM-DD format.
   * @returns {Promise<void>}
   */
  async function refreshDayList(yyyyMmDd: string) {
    const s = startOfDayYmd(yyyyMmDd);
    const e = endOfDayYmd(yyyyMmDd);
    const calIds = deviceCalendarIds.length
      ? deviceCalendarIds
      : calendarId
        ? [calendarId]
        : [];
    const events = calIds.length
      ? await DeviceCalendar.getEventsAsync(calIds, s, e)
      : [];

    events.sort(
      (a, b) =>
        new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
    );
    setEventsForDay(events);

    // Use generic getDocuments for Firestore query
    const eExclusive = new Date(e.getTime() + 1);

    // const snap = await firestore()
    //   .collection(TEAM_SESSIONS)
    //   .where("startAt", ">=", firestore.Timestamp.fromDate(s))
    //   .where("startAt", "<", firestore.Timestamp.fromDate(eExclusive))
    //   .get();
    const snap = await getDocuments<FirebaseTeamSessionDoc>(
      "",
      query(
        collection(DB, TEAM_SESSIONS_NAME),
        where("startAt", ">=", Timestamp.fromDate(s)),
        where("startAt", "<", Timestamp.fromDate(eExclusive))
      )
    );

    const mapping: Record<string, { name: string; color?: string }> = {};

    snap.forEach((data: FirebaseTeamSessionDoc) => {
      if (data.eventId) {
        const teamId = data.teamId as string | undefined;
        const name = teamId
          ? (nameById[teamId] ?? data.teamName ?? teamId)
          : (data.teamName ?? "No Team");
        const color =
          data.teamColor ?? (teamId ? colorById[teamId] : undefined);
        mapping[data.eventId] = { name, color };
      }
    });

    setSessionTeams(mapping);
  }

  /**
   * Handles month change in calendar UI.
   * @param {CalendarDate} m - New month date object.
   * @returns {Promise<void>}
   */
  async function onMonthChange(m: CalendarDate) {
    setVisibleMonth(m.dateString);
    if (calendarId)
      await refreshMonthDots(
        calendarId,
        m.dateString,
        selectedDate,
        hasSelection
      );
  }

  /**
   * Handles day press in calendar UI.
   * @param {CalendarDate} d - Pressed day date object.
   * @returns {Promise<void>}
   */
  async function onDayPress(d: CalendarDate) {
    setSelectedDate(d.dateString);
    setHasSelection(true);
    if (calendarId) {
      await refreshDayList(d.dateString);
      await refreshMonthDots(calendarId, visibleMonth, d.dateString, true);
    }
  }

  // Open add/edit
  /**
   * Opens the add session modal and resets form state.
   */
  function openAdd() {
    setIsEditing(false);
    setEditingEventId(null);
    setDraftDate(selectedDate);
    setTitle("");
    setStartTime(new Date());
    setEndTime(new Date(Date.now() + ONE_HOUR));
    setLocation("");
    setNotes("");
    setOpen(true);
  }

  /**
   * Opens the edit session modal and loads session data.
   * @param {DeviceCalendar.Event} event - Event to edit.
   */
  function openEdit(event: DeviceCalendar.Event) {
    setIsEditing(true);
    setEditingEventId(event.id);
    setDraftDate(toLocalYmd(new Date(event.startDate)));
    setTitle(event.title || "");
    setStartTime(new Date(event.startDate));
    setEndTime(new Date(event.endDate));
    setLocation(event.location || "");
    setNotes(event.notes || "");
    (async () => {
      const docs = await getDocuments<FirebaseTeamSessionDoc>(
        "",
        query(
          collection(DB, TEAM_SESSIONS_NAME),
          where("eventId", "==", event.id),
          limit(1)
        )
      );
      if (docs.length > 0) {
        setSelectedTeamId(docs[0].teamId || null);
      }
    })();
    setOpen(true);
  }

  // Android time pickers
  /**
   * Opens the Android time picker for start or end time.
   * @param {"start"|"end"} field - Which time field to edit.
   */
  function openTimePicker(field: "start" | "end") {
    const initial = field === "start" ? startTime : endTime;
    DateTimePickerAndroid.open({
      value: initial,
      mode: "time",
      is24Hour: false,
      onChange: (_, selected) => {
        if (!selected) return;
        if (field === "start") setStartTime(selected);
        else setEndTime(selected);
      },
    });
  }

  // Create or update (SAVES TO FIRESTORE with createdBy)
  /**
   * Saves a new or edited session to device calendar and Firestore.
   * @returns {Promise<void>}
   */
  async function saveSession() {
    if (!calendarId) return;
    const cleanTitle = (title ?? "").trim();
    if (!cleanTitle) return Alert.alert("Please add a title.");

    const gid = GoogleSignin.getCurrentUser()?.user?.id ?? null;
    if (!gid) return Alert.alert("Error", "Google ID not found.");

    const start = parseYmd(draftDate);
    start.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);

    const end = parseYmd(draftDate);
    end.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);

    if (end <= start) return Alert.alert("End time must be after start time.");

    try {
      if (isEditing && editingEventId) {
        if (!selectedTeamId) {
          return Alert.alert("Please select a team for this session.");
        }

        // 1) Update device calendar
        await DeviceCalendar.updateEventAsync(editingEventId, {
          title: cleanTitle,
          startDate: start,
          endDate: end,
          location: location || undefined,
          notes: notes || undefined,
        });

        // 2) Update Firestore
        const docs = await getDocuments<FirebaseTeamSessionDoc>(
          "",
          query(
            collection(DB, TEAM_SESSIONS_NAME),
            where("eventId", "==", editingEventId)
          )
        );

        if (docs.length > 0) {
          const teamNameSafe =
            coachTeams.find((t) => t.id === selectedTeamId)?.name ??
            selectedTeamId ??
            "Unknown";

          const teamColorSafe =
            coachTeams.find((t) => t.id === selectedTeamId)?.color ?? "#999999";

          const batch = writeBatch(DB);
          docs.forEach((docx) => {
            batch.set(
              doc(DB, TEAM_SESSIONS_NAME, docx.id),
              {
                teamId: selectedTeamId as string,
                teamName: teamNameSafe,
                teamColor: teamColorSafe,
                title: cleanTitle,
                cardTitle: cleanTitle,
                startAt: Timestamp.fromDate(start),
                endAt: Timestamp.fromDate(end),
                location: (location ?? "").trim(),
                coachNote: (notes ?? "").trim(),
                createdBy: gid,
                updatedAt: Timestamp.now(),
              },
              { merge: true }
            );
          });
          await batch.commit();
        }
      } else {
        // 1) Create device calendar event
        const eventId = await DeviceCalendar.createEventAsync(calendarId, {
          title: cleanTitle,
          startDate: start,
          endDate: end,
          location: location || undefined,
          notes: notes || undefined,
        });

        if (!selectedTeamId) {
          return Alert.alert("Please select a team for this session.");
        }

        const teamNameSafe =
          coachTeams.find((t) => t.id === selectedTeamId)?.name ??
          selectedTeamId ??
          "Unknown";

        const teamColorSafe =
          coachTeams.find((t) => t.id === selectedTeamId)?.color ?? "#999999";

        // 2) Create Firestore doc
        await addDocument<FirebaseTeamSessionDoc>(
          {
            id: "",
            teamId: selectedTeamId,
            teamName: teamNameSafe,
            teamColor: teamColorSafe,
            title: cleanTitle,
            cardTitle: cleanTitle,
            startAt: Timestamp.fromDate(start),
            endAt: Timestamp.fromDate(end),
            location: (location ?? "").trim(),
            coachNote: (notes ?? "").trim(),
            eventId,
            createdBy: gid,
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now(),
          },
          TEAM_SESSIONS_NAME
        );
      }
    } catch (e: any) {
      console.error(e);
      return Alert.alert("Failed to save (write)", e?.message ?? String(e));
    }

    // refresh UI
    try {
      setOpen(false);
      await refreshDayList(selectedDate);
      await refreshMonthDots(calendarId!, visibleMonth, selectedDate, true);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 1500);
    } catch (e: any) {
      console.error(e);
      Alert.alert("Saved, but failed to refresh", e?.message ?? String(e));
    }
  }

  // Delete
  /**
   * Prompts user to delete a session and removes it from calendar and Firestore.
   * @param {DeviceCalendar.Event} event - Event to delete.
   * @returns {Promise<void>}
   */
  async function askDelete(event: DeviceCalendar.Event) {
    if (!calendarId) return;
    Alert.alert(
      "Delete this session?",
      "This will remove it from your calendar.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          onPress: async () => {
            try {
              await DeviceCalendar.deleteEventAsync(event.id);
              const docs = await getDocuments<FirebaseTeamSessionDoc>(
                "",
                query(
                  collection(DB, TEAM_SESSIONS_NAME),
                  where("eventId", "==", event.id)
                )
              );
              const batch = writeBatch(DB);
              docs.forEach((docx) =>
                batch.delete(doc(DB, TEAM_SESSIONS_NAME, docx.id))
              );
              await batch.commit();
              await refreshDayList(selectedDate);
              await refreshMonthDots(
                calendarId!,
                visibleMonth,
                selectedDate,
                true
              );
            } catch (e: any) {
              console.error(e);
              Alert.alert("Delete failed", e?.message ?? String(e));
            }
          },
        },
      ]
    );
  }

  return (
    <View style={styles.container}>
      {/* top */}
      <View style={styles.topRow}>
        <Text style={styles.screenTitle}>Calendar</Text>
        <TouchableOpacity onPress={openAdd} style={styles.addBtn}>
          <Text style={styles.addBtnText}>Add Session</Text>
        </TouchableOpacity>
      </View>

      <MyCalendar
        current={selectedDate} // start with TODAY, but update to keep selected day in view
        onDayPress={onDayPress}
        onMonthChange={onMonthChange}
        markedDates={{
          ...marked,
          [toLocalYmd(new Date())]: {
            ...(marked[toLocalYmd(new Date())] || {}),
            selected: true,
            selectedColor: "#468189",
            selectedTextColor: "#ffffff",
          },
          [selectedDate]: {
            ...(marked[selectedDate] || {}),
            selected: true,
            selectedColor: "#a9cacf",
            selectedTextColor: "#031926",
          },
        }}
        markingType="multi-dot"
        enableSwipeMonths
        theme={{
          arrowColor: "#468189",
          monthTextColor: "#031926",
          textDayFontWeight: "500",
          textDayStyle: { color: "#031926" },
        }}
      />

      {/* day list */}
      <View style={{ marginTop: 12 }}>
        <Text style={styles.dayHeader}>
          {parseYmd(selectedDate).toLocaleDateString(undefined, {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
          {eventsForDay.length
            ? ` • ${eventsForDay.length} session${eventsForDay.length > 1 ? "s" : ""}`
            : ""}
        </Text>

        {eventsForDay.length ? (
          <ScrollView
            style={{ maxHeight: 360 }}
            contentContainerStyle={{ paddingBottom: 8 }}
          >
            {eventsForDay.map((event) => (
              <View
                key={`${event.id}-${event.startDate}`}
                style={styles.dayCard}
              >
                <View style={[styles.cardRow, styles.rowFix]}>
                  <Text
                    style={[
                      styles.textFix,
                      { fontWeight: "600", fontSize: 18, marginBottom: 4 },
                    ]}
                  >
                    {event.title || "Session"}
                  </Text>
                </View>

                <View style={[styles.cardRow, styles.rowFix]}>
                  <MaterialCommunityIcons
                    name="account-group"
                    size={14}
                    color={sessionTeams[event.id]?.color ?? "#031926"}
                    style={styles.iconFix}
                  />
                  <Text style={styles.textFix}>
                    {sessionTeams[event.id]?.name ?? "No Team"}
                  </Text>
                </View>

                <View style={[styles.cardRow, styles.rowFix]}>
                  <MaterialCommunityIcons
                    name="clock-time-four-outline"
                    size={14}
                    style={styles.iconFix}
                  />
                  <Text>
                    {new Date(event.startDate).toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    })}{" "}
                    -
                    {new Date(event.endDate).toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    })}{" "}
                    (
                    {diffMinutes(
                      new Date(event.startDate),
                      new Date(event.endDate)
                    )}{" "}
                    mins)
                  </Text>
                </View>

                {event.location ? (
                  <View style={[styles.cardRow, styles.rowFix]}>
                    <MaterialCommunityIcons
                      name="map-marker"
                      size={14}
                      color="#031926"
                      style={styles.iconFix}
                    />
                    <Text style={[styles.textFix, styles.textPadRight40]}>
                      {event.location}
                    </Text>
                  </View>
                ) : null}

                {event.notes ? (
                  <View style={[styles.cardRow, styles.rowFix]}>
                    <MaterialCommunityIcons
                      name="note-text-outline"
                      size={14}
                      color="#031926"
                      style={styles.iconFix}
                    />
                    <Text style={[styles.textFix, styles.textPadRight40]}>
                      {event.notes}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    onPress={() => askDelete(event)}
                    style={[styles.actionBtn, styles.deleteBtn]}
                  >
                    <Text style={[styles.actionText, { color: "#ffffff" }]}>
                      Delete Session
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openEdit(event)}
                    style={[styles.actionBtn, styles.editBtn]}
                  >
                    <Text style={[styles.actionText, { color: "#468189" }]}>
                      Edit Session
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        ) : (
          <View style={styles.dayCard}>
            <Text style={{ color: "#031926" }}>No sessions</Text>
          </View>
        )}
      </View>

      {/* add/edit modal */}
      <Modal visible={open} animationType="slide">
        <View style={styles.sheet}>
          {/* header */}
          <View style={styles.sheetHeader}>
            <TouchableOpacity onPress={() => setOpen(false)}>
              <Text style={styles.cancel}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={saveSession}>
              <Text style={styles.save}>Save</Text>
            </TouchableOpacity>
          </View>

          {/* title */}
          <View style={{ paddingHorizontal: 12, marginBottom: 10 }}>
            <TextInput
              placeholder="ADD TITLE"
              placeholderTextColor="#B9B9B9"
              value={title}
              onChangeText={setTitle}
              style={{
                fontSize: 20,
                fontWeight: "700",
                paddingVertical: 8,
                borderBottomWidth: 0,
                borderWidth: 0,
                backgroundColor: "transparent",
              }}
            />
          </View>

          {/* inline calendar */}
          <MyCalendar
            current={draftDate}
            onDayPress={(d: CalendarDate) => setDraftDate(d.dateString)}
            markedDates={{
              [toLocalYmd(new Date())]: {
                selected: true,
                selectedColor: "#468189",
                selectedTextColor: "#ffffff",
              },
              [draftDate]: {
                selected: true,
                selectedColor: "#a9cacf",
                selectedTextColor: "#031926",
              },
            }}
            enableSwipeMonths
            theme={{
              selectedDayBackgroundColor: "#468189",
              selectedDayTextColor: "#ffffff",
              arrowColor: "#468189",
            }}
          />

          {/* details */}
          <View style={styles.fieldBlock}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 6,
              }}
            >
              <MaterialCommunityIcons
                name="calendar-month-outline"
                size={20}
                color="#031926"
                style={{ marginRight: 6 }}
              />
              <Text style={styles.lineLeft}>
                {weekdayName(parseYmd(draftDate))},{" "}
                {parseYmd(draftDate).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })}
              </Text>
            </View>

            <View style={{ flexDirection: "row", marginBottom: 4 }}>
              <Text style={[styles.timeHalf, { marginLeft: 4 }]}>
                Start Time
              </Text>
              <View style={{ width: 12 }} />
              <Text style={[styles.timeHalf, { marginLeft: 30 }]}>
                End Time
              </Text>
            </View>

            {/* time pickers */}
            <View style={styles.inputRow}>
              <TouchableOpacity
                onPress={() => openTimePicker("start")}
                style={[styles.input]}
              >
                <Text>
                  {startTime.toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </Text>
              </TouchableOpacity>
              <Text style={styles.timeDash}> — </Text>
              <TouchableOpacity
                onPress={() => openTimePicker("end")}
                style={[styles.input]}
              >
                <Text>
                  {endTime.toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={{ textAlign: "right", marginTop: 4, marginRight: 4 }}>
              Duration: {diffMinutes(startTime, endTime)} mins
            </Text>

            {/* teams */}
            {loadingTeams && (
              <Text style={{ color: "#888", marginTop: 6, marginLeft: 12 }}>
                Loading teams…
              </Text>
            )}
            {teamLoadError && (
              <Text style={{ color: "#c00", marginTop: 6, marginLeft: 12 }}>
                Failed to load teams: {teamLoadError}
              </Text>
            )}

            {/* Team selector */}
            <TeamChips
              teams={coachTeams}
              value={selectedTeamId}
              onChange={(id) => setSelectedTeamId(id)}
            />

            <View style={[styles.sectionDivider, { marginTop: 14 }]} />

            {/* location */}
            <View style={[styles.inputRow, { marginTop: 15 }]}>
              <View
                style={{
                  width: 110,
                  flexDirection: "row",
                  alignItems: "center",
                }}
              >
                <MaterialCommunityIcons
                  name="map-marker"
                  size={18}
                  color="#031926"
                  style={{ marginRight: 3 }}
                />
                <Text style={{ color: "#031926" }}>Add location</Text>
              </View>

              <TextInput
                placeholder="Add a location"
                value={location}
                onChangeText={setLocation}
                style={styles.input}
              />
            </View>

            {/* notes */}
            <View style={styles.inputRow}>
              <View
                style={{
                  width: 110,
                  flexDirection: "row",
                  alignItems: "center",
                }}
              >
                <MaterialCommunityIcons
                  name="note-text-outline"
                  size={18}
                  color="#031926"
                  style={{ marginRight: 4 }}
                />
                <Text style={{ color: "#031926" }}>Add note</Text>
              </View>

              <TextInput
                placeholder="Add notes"
                value={notes}
                onChangeText={setNotes}
                style={[styles.input, { height: 80, textAlignVertical: "top" }]}
                multiline
              />
            </View>
          </View>
        </View>
      </Modal>

      {savedBanner && (
        <View style={styles.savedAlert}>
          <Text style={{ color: "#ffffff", fontWeight: "600" }}>
            The session has been saved
          </Text>
        </View>
      )}
    </View>
  );
}
