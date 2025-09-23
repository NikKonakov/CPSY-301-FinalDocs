import { MaterialCommunityIcons } from "@expo/vector-icons";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import * as DeviceCalendar from "expo-calendar";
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
import {
  endOfDayYmd,
  firstDayOfMonth,
  lastDayOfMonth,
  parseYmd,
  startOfDayYmd,
  toLocalYmd,
} from "../../lib/date-helper";
import { weekdayName } from "../../lib/time-helper";
import styles from "../../styles/calendar.styles";

import { useSession } from "@/context/ctx";
import {
  addDocument,
  DB,
  DB_COLLECTION_TEAMSESSIONS,
  deleteDocument,
  updateDocument,
} from "@/firebase/firestoreFunctions";
import { serverTimestamp, Timestamp } from "@react-native-firebase/firestore";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { useLocalSearchParams } from "expo-router";

// Reference: https://docs.expo.dev/versions/latest/sdk/calendar/

type CalendarDate = {
  dateString: string; // YYYY-MM-DD
  day: number;
  month: number;
  year: number;
  timestamp: number;
};

// time constants in milliseconds
const ONE_MINUTE = 60 * 1000;
const ONE_HOUR = 60 * ONE_MINUTE;

const ymdFromDate = (d: Date) => d.toISOString().slice(0, 10);

type CoachTeam = { id: string; name: string };
const TEAM_COLORS = ["#1f77b4", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd"];

function hashTeamId(id: string) {
  let h = 5381;
  for (let i = 0; i < id.length; i++) {
    h = (h << 5) + h + id.charCodeAt(i);
  }
  return Math.abs(h);
}

function colorForTeam(teamId: string) {
  const idx = hashTeamId(teamId) % TEAM_COLORS.length;
  return TEAM_COLORS[idx];
}

// duration in minutes
function diffMinutes(a: Date, b: Date): number {
  const diffMs = b.getTime() - a.getTime();
  if (diffMs <= 0) return 0;
  return Math.round(diffMs / ONE_MINUTE);
}

// Chip-based team selector
function TeamChips({
  teams,
  value,
  onChange,
  loading,
  error,
}: {
  teams: { id: string; name: string }[];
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
                    backgroundColor: colorForTeam(t.id),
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

export default function CalendarScreen() {
  const TODAY = toLocalYmd(new Date());

  // Team state
  const [coachTeams, setCoachTeams] = useState<CoachTeam[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [teamLoadError, setTeamLoadError] = useState<string | null>(null);
  const [sessionTeams, setSessionTeams] = useState<Record<string, string>>({});

  const nameById = React.useMemo(
    () => Object.fromEntries(coachTeams.map((t) => [t.id, t.name])),
    [coachTeams]
  );

  const [sessions, setSessions] = useState<any[]>([]);

  // Calendar state
  const [calendarId, setCalendarId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(TODAY);
  const [hasSelection, setHasSelection] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState<string>(TODAY);
  const [marked, setMarked] = useState<Record<string, any>>({});
  const [eventsForDay, setEventsForDay] = useState<DeviceCalendar.Event[]>([]);

  const { focusEventId } = useLocalSearchParams<{ focusEventId?: string }>();

  // Modal/edit state
  const [open, setOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);

  const [draftDate, setDraftDate] = useState<string>(TODAY);
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState<Date>(new Date());
  const [endTime, setEndTime] = useState<Date>(new Date(Date.now() + ONE_HOUR));
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [savedBanner, setSavedBanner] = useState(false);

  const startComposed = composeDraftDateTime(draftDate, startTime);
  const endComposed = composeDraftDateTime(draftDate, endTime);
  const _end =
    endComposed <= startComposed
      ? new Date(endComposed.getTime() + 24 * 60 * 60 * 1000)
      : endComposed;

  const { focusDate } = useLocalSearchParams<{ focusDate?: string }>();

  // Derive coachUid once (prefer Firebase Auth, fallback to useSession JSON)
  const { session } = useSession() as any;
  const coachUid = React.useMemo(() => {
    return GoogleSignin.getCurrentUser()?.user.id;
  }, []);

  // Device calendar init
  useEffect(() => {
    async function initCalendar() {
      const available = await DeviceCalendar.isAvailableAsync();
      if (!available) {
        Alert.alert("Calendar not available on this device.");
        return;
      }
      const { status } = await DeviceCalendar.requestCalendarPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Calendar permission was not granted.");
        return;
      }
      const calendars = await DeviceCalendar.getCalendarsAsync(
        DeviceCalendar.EntityTypes.EVENT
      );
      if (!calendars || calendars.length === 0) {
        Alert.alert("No calendars found.");
        return;
      }
      const writable = calendars.filter((c) => c.allowsModifications);
      const chosen = writable[0]?.id || calendars[0].id;
      setCalendarId(chosen);

      await refreshMonthDots(chosen, visibleMonth, selectedDate, hasSelection);
      await refreshDayList(chosen, selectedDate);
    }
    initCalendar();
  }, []);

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

  useEffect(() => {
    (async () => {
      if (!calendarId || !focusDate) return;
      const d = new Date(String(focusDate));
      if (isNaN(d.getTime())) return;

      const ymd = toLocalYmd(d);
      setSelectedDate(ymd);
      setHasSelection(true);
      await refreshDayList(calendarId, ymd);
      await refreshMonthDots(calendarId, ymd, ymd, true);
    })();
  }, [calendarId, focusDate]);

  async function loadAllTeams() {
    try {
      setLoadingTeams(true);
      const db_collection = DB.collection("teams");
      const snap = await db_collection.get();
      const result: CoachTeam[] = snap.docs.map((doc) => {
        const data = doc.data() as any;
        return { id: doc.id, name: data?.name ?? doc.id };
      });
      setCoachTeams(result);
      setSelectedTeamId((prev) => prev ?? result[0]?.id ?? null);
      setTeamLoadError(null);
    } catch (e: any) {
      console.error("[teams] load error", e);
      const msg =
        e?.code === "permission-denied" ||
        /Missing or insufficient permissions/i.test(e?.message)
          ? "You’re signed in, but don’t have permission to read teams. Check Firestore rules."
          : (e?.message ?? String(e));
      setTeamLoadError(msg);
      setCoachTeams([]);
    } finally {
      setLoadingTeams(false);
    }
  }

  useEffect(() => {
    (async () => {
      if (!focusEventId) return;

      let startAt: Date | null = null;
      const inMemory = sessions.find(
        (s) => s?.meta?.eventId === String(focusEventId)
      );
      if (inMemory?.time?.startTime) {
        startAt = new Date(inMemory.time.startTime);
      }

      if (!startAt) {
        // const qs = query(
        //   collection(db, "teamSessions"),
        //   where("eventId", "==", String(focusEventId))
        // );
        // const snap = await getDocs(qs);
        const snap = await DB_COLLECTION_TEAMSESSIONS.where(
          "eventId",
          "==",
          String(focusEventId)
        ).get();

        const doc = snap.docs?.[0];
        const d = doc?.data() as any;
        startAt = d?.startAt?.toDate?.() ?? null;
      }

      if (!startAt) return;

      const ymd = ymdFromDate(startAt);
      setSelectedDate(ymd);
      setHasSelection?.(true);
      if (calendarId) {
        await refreshDayList(calendarId, ymd);
      }
      if (calendarId) {
        await refreshMonthDots(calendarId, ymd, ymd, true);
      }
    })();
  }, [focusEventId, sessions, calendarId]);

  async function refreshMonthDots(
    calId: string,
    yyyyMmDd: string,
    highlightedDate?: string,
    selectedOn?: boolean
  ) {
    try {
      const start = firstDayOfMonth(yyyyMmDd);
      const end = lastDayOfMonth(yyyyMmDd);

      // const sessionsRef = collection(db, "teamSessions");
      // const qSessions = query(
      //   sessionsRef,
      //   where("startAt", ">=", Timestamp.fromDate(start)),
      //   where("startAt", "<=", Timestamp.fromDate(end))
      // );

      const snap = await DB_COLLECTION_TEAMSESSIONS.where(
        "startAt",
        ">=",
        Timestamp.fromDate(start)
      )
        .where("startAt", "<=", Timestamp.fromDate(end))
        .get();

      const dayDots = new Map<string, Map<string, true>>();
      snap.forEach((doc) => {
        const data = doc.data() as any;
        const teamId = data?.teamId as string | undefined;
        const startAt = data?.startAt?.toDate?.() as Date | undefined;
        if (!teamId || !startAt) return;
        const day = toLocalYmd(startAt);
        if (!dayDots.has(day)) dayDots.set(day, new Map());
        dayDots.get(day)!.set(teamId, true);
      });

      const newMarked: Record<string, any> = {};
      dayDots.forEach((teamsSet, day) => {
        const dots = Array.from(teamsSet.keys())
          .slice(0, 5)
          .map((teamId) => ({ key: teamId, color: colorForTeam(teamId) }));
        newMarked[day] = { marked: dots.length > 0, dots };
      });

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
  async function refreshDayList(calId: string, yyyyMmDd: string) {
    const s = startOfDayYmd(yyyyMmDd);
    const e = endOfDayYmd(yyyyMmDd);
    const events = await DeviceCalendar.getEventsAsync([calId], s, e);
    events.sort(
      (a, b) =>
        new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
    );
    setEventsForDay(events);

    // const sessionsRef = collection(db, "teamSessions");
    // const q = query(
    //   sessionsRef,
    //   where("startAt", ">=", Timestamp.fromDate(s)),
    //   where("startAt", "<=", Timestamp.fromDate(e))
    // );
    // const snap = await getDocs(q);

    const snap = await DB_COLLECTION_TEAMSESSIONS.where(
      "startAt",
      ">=",
      Timestamp.fromDate(s)
    )
      .where("startAt", "<=", Timestamp.fromDate(e))
      .get();

    const mapping: Record<string, string> = {};
    snap.forEach((docSnap) => {
      const data = docSnap.data() as any;
      if (data.eventId && data.teamId) {
        const teamName = nameById[data.teamId] ?? data.teamName ?? data.teamId;
        mapping[data.eventId] = teamName;
      }
    });
    setSessionTeams(mapping);
  }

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

  async function onDayPress(d: CalendarDate) {
    setSelectedDate(d.dateString);
    setHasSelection(true);
    if (calendarId) {
      await refreshDayList(calendarId, d.dateString);
      await refreshMonthDots(calendarId, visibleMonth, d.dateString, true);
    }
  }

  // Open add/edit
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
      // const sessionsRef = collection(db, "teamSessions");
      // const q = query(sessionsRef, where("eventId", "==", event.id));
      // const snap = await getDocs(q);

      const snap = await DB_COLLECTION_TEAMSESSIONS.where(
        "eventId",
        "==",
        event.id
      ).get();

      if (!snap.empty) {
        const data = snap.docs[0].data() as any;
        setSelectedTeamId(data.teamId || null);
      }
    })();
    setOpen(true);
  }

  function composeDraftDateTime(yyyyMmDd: string, t: Date) {
    const d = parseYmd(yyyyMmDd); // date: yyyy-MM-dd 00:00 local
    d.setHours(t.getHours(), t.getMinutes(), 0, 0); // copy time-of-day
    return d;
  }

  // Android time pickers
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
  async function saveSession() {
    if (!calendarId) return; // should not happen
    if (!title) return Alert.alert("Please add a title.");

    const start = parseYmd(draftDate);
    start.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);

    const end = parseYmd(draftDate);
    end.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);

    if (end <= start) return Alert.alert("End time must be after start time.");
    if (!coachUid) return Alert.alert("Error", "Coach UID not found.");

    // if editing, update the event. If adding, create a new event
    try {
      if (isEditing && editingEventId) {
        // 1) Update device calendar event
        await DeviceCalendar.updateEventAsync(editingEventId, {
          title,
          startDate: start,
          endDate: end,
          location: location || undefined,
          notes: notes || undefined,
        });

        // 2) Update related Firestore docs (found by eventId)
        // const sessionsRef = collection(db, "teamSessions");
        // const q = query(sessionsRef, where("eventId", "==", editingEventId));
        // const snap = await getDocs(q);

        const snap = await DB_COLLECTION_TEAMSESSIONS.where(
          "eventId",
          "==",
          editingEventId
        ).get();

        await Promise.all(
          snap.docs.map(
            (d) => {
              updateDocument(
                {
                  id: d.id,
                  teamId: selectedTeamId,
                  title,
                  startAt: Timestamp.fromDate(start),
                  endAt: Timestamp.fromDate(end),
                  location: location || "",
                  coachNote: notes || "",
                  createdBy: coachUid, // keep consistent
                  updatedAt: serverTimestamp(),
                },
                "teamSessions"
              );
            }
            // updateDoc(doc(db, "teamSessions", d.id), {
            //   teamId: selectedTeamId,
            //   title,
            //   startAt: Timestamp.fromDate(start),
            //   endAt: Timestamp.fromDate(end),
            //   location: location || "",
            //   coachNote: notes || "",
            //   createdBy: coachUid, // keep consistent
            //   updatedAt: serverTimestamp(),
            // })
          )
        );
      } else {
        // 1) Create device calendar event
        const eventId = await DeviceCalendar.createEventAsync(calendarId, {
          title,
          startDate: start,
          endDate: end,
          location: location || undefined,
          notes: notes || undefined,
        });

        if (!selectedTeamId) {
          return Alert.alert("Please select a team for this session.");
        }

        // 2) Save to Firestore (root /teamSessions)
        // await addDoc(collection(db, "teamSessions"), {
        //   teamId: selectedTeamId,
        //   teamName:
        //     coachTeams.find((t) => t.id === selectedTeamId)?.name ?? "Unknown",
        //   title,
        //   startAt: Timestamp.fromDate(start),
        //   endAt: Timestamp.fromDate(end),
        //   location: location || "",
        //   coachNote: notes || "",
        //   eventId,
        //   createdBy: coachUid, //for dashboard query
        //   createdAt: serverTimestamp(),
        //   updatedAt: serverTimestamp(),
        // });

        addDocument(
          {
            teamId: selectedTeamId,
            teamName:
              coachTeams.find((t) => t.id === selectedTeamId)?.name ??
              "Unknown",
            title,
            startAt: Timestamp.fromDate(start),
            endAt: Timestamp.fromDate(end),
            location: location || "",
            coachNote: notes || "",
            eventId,
            createdBy: coachUid, //for dashboard query
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          "teamSessions"
        );
      }

      setOpen(false);
      await refreshDayList(calendarId!, selectedDate);
      await refreshMonthDots(calendarId!, visibleMonth, selectedDate, true);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 1500); // hide after 1.5s
    } catch (e: any) {
      // log error to the console and show alert
      console.error(e);
      Alert.alert("Failed to save", e?.message ?? String(e));
    }
  }

  // Delete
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

              // const sessionsRef = collection(db, "teamSessions");
              // const q = query(sessionsRef, where("eventId", "==", event.id));
              // const snap = await getDocs(q);

              const snap = await DB_COLLECTION_TEAMSESSIONS.where(
                "eventId",
                "==",
                event.id
              ).get();

              await Promise.all(
                snap.docs.map((d) => deleteDocument(d, "teamsSessions"))
              );
              await refreshDayList(calendarId!, selectedDate);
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
                    color="#031926"
                    style={styles.iconFix}
                  />
                  <Text style={styles.textFix}>
                    {sessionTeams[event.id] || "No Team"}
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
