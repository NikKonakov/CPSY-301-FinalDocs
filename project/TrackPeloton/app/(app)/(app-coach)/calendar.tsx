/* eslint-disable import/no-duplicates */
import {
  parseYmd,
  toLocalYmd,
  weekdayName,
} from "@/_utils/timeUtils";

import styles from "@/styles/calendar.styles";
import { CalendarDate, DaySession, MonthDotMap } from "@/types/calendarTypes";
import type { Team } from "@/types/teamsTypes";
import type { FirebaseReturnedDocument } from "@/types/dbTypes";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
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
import { useSession } from "@/context/authContext";
import type { FirebaseAuthUser } from "@/types/authTypes";

import { getDocument, getDocuments } from "@/firebase/firestoreFunctions";
import {
  createTeamSessionDoc,
  updateTeamSessionDoc,
  deleteTeamSessionDoc,
} from "@/firebase/firestoreFunctions";

import { useFocusDateBySessionId } from "@/firebase/hooks/useTeamSessions";

import {
  buildMonthDotsShared,
  loadDaySessionsShared,
} from "@/_utils/calendar.shared";
import { useFocusEffect, useLocalSearchParams } from "expo-router";

// time constants in milliseconds
const ONE_MINUTE = 60 * 1000;
const ONE_HOUR = 60 * ONE_MINUTE;

/** Calculate minute difference between two Date objects */
function diffMinutes(a: Date, b: Date): number {
  const diffMs = b.getTime() - a.getTime();
  if (diffMs <= 0) return 0;
  return Math.round(diffMs / ONE_MINUTE);
}

/** Chip-based team selector component */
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
      <View style={[styles.inputRow, { alignItems: "center", marginBottom: 6 }]}>
        <View style={{ width: 110, flexDirection: "row", alignItems: "center" }}>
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

export default function CalendarScreen() {
  const { focusEventId } = useLocalSearchParams<{ focusEventId?: string }>();
  const TODAY = toLocalYmd(new Date());
  const [focusHandled, setFocusHandled] = useState(false);
  const monthKey = (ymd: string) => ymd.slice(0, 7); 
  const appliedFocusIdRef = React.useRef<string | null>(null);

  // Current session user
  const { userData } = useSession() as {
    userData: FirebaseAuthUser[] | FirebaseAuthUser | undefined;
  };
  const sessionUser = Array.isArray(userData) ? userData[0] : userData;
  const createdBy = sessionUser?.id ?? (sessionUser as any)?.user?.id ?? null;

  // Team state
  const [coachTeams, setCoachTeams] = useState<
    (Team & FirebaseReturnedDocument)[]
  >([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [teamLoadError, setTeamLoadError] = useState<string | null>(null);

  // Calendar state
  const [selectedDate, setSelectedDate] = useState<string>(TODAY);
  const [hasSelection, setHasSelection] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState<string>(TODAY);
  const [marked, setMarked] = useState<Record<string, any>>({});
  const [sessions, setSessions] = useState<DaySession[]>([]);
  const [savedBanner, setSavedBanner] = useState(false);

  // Modal/edit state
  const [open, setOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);

  const [draftDate, setDraftDate] = useState<string>(TODAY);
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState<Date>(new Date());
  const [endTime, setEndTime] = useState<Date>(
    new Date(Date.now() + ONE_HOUR)
  );
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");

  const markedForCalendar = {
    ...marked,
    ...( (!hasSelection || selectedDate === TODAY) && {
      [TODAY]: {
        ...(marked[TODAY] || {}),
        selected: true,
        selectedColor: "#468189",
        selectedTextColor: "#ffffff",
      },
    }),
    [selectedDate]: {
      ...(marked[selectedDate] || {}),
      selected: true,
      selectedColor: "#a9cacf",
      selectedTextColor: "#031926",
    },
  };

  /** Load all teams (shared model) */
  async function loadAllTeams() {
    try {
      setTeamLoadError(null);
      setLoadingTeams(true);
      const teams = await getDocuments<Team & FirebaseReturnedDocument>(
        "teams"
      );
      setCoachTeams(teams);
      setSelectedTeamId((prev) => prev ?? teams[0]?.id ?? null);
    } catch (e: any) {
      console.warn("[teams] load error", e);
      setCoachTeams([]);
      setTeamLoadError(e?.message ?? String(e));
    } finally {
      setLoadingTeams(false);
    }
  }

  /** Refresh sessions for the selected day */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const refreshDayList = React.useCallback(async (yyyyMmDd: string) => {
    if (!coachTeams.length) {
      setSessions([]);
      return;
    }
    const list = await loadDaySessionsShared(coachTeams, yyyyMmDd);
    setSessions(list);
  }, [coachTeams]);

  const refreshMonthDots = React.useCallback(
    async (yyyyMmDd: string, highlightedDate?: string, selectedOn?: boolean) => {
      if (!coachTeams.length) {
        setMarked({});
        return;
      }
      const dots: MonthDotMap = await buildMonthDotsShared(coachTeams, yyyyMmDd);
      const newMarked: Record<string, any> = {};
      for (const [day, v] of Object.entries(dots)) {
        newMarked[day] = { marked: true, dots: v.dots };
      }
      const on = selectedOn ?? hasSelection;
      const sel = on ? highlightedDate ?? selectedDate : toLocalYmd(new Date());
      if (sel) {
        newMarked[sel] = {
          ...(newMarked[sel] || {}),
          selected: true,
          selectedColor: "#468189",
          selectedTextColor: "#ffffff",
        };
      }
      setMarked(newMarked);
    },
    [coachTeams, hasSelection, selectedDate]
  );

  // Initial load
  useEffect(() => {
    (async () => {
      await loadAllTeams();
      await refreshMonthDots(visibleMonth);
      await refreshDayList(selectedDate);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFocusDate = React.useCallback(
    async (ymd: string) => {
      if (focusHandled) return;
      setFocusHandled(true);

      setSelectedDate(ymd);
      setVisibleMonth(ymd);
      setHasSelection(true);

      await refreshDayList(ymd);
      await refreshMonthDots(ymd, ymd, true);
    },
    [focusHandled, refreshDayList, refreshMonthDots]
  );

    const focusByEventId = React.useCallback(async () => {
    if (!focusEventId) return;
    if (appliedFocusIdRef.current === String(focusEventId)) return;

    const doc = await getDocument<any>(String(focusEventId), "teamSessions");
    const ts = doc?.startAt;
    const startAt: Date | null =
      ts?.toDate ? ts.toDate() : (ts instanceof Date ? ts : null);
    if (!startAt) return;

    const y = startAt.getFullYear();
    const m = `${startAt.getMonth() + 1}`.padStart(2, "0");
    const d = `${startAt.getDate()}`.padStart(2, "0");
    const ymd = `${y}-${m}-${d}`;

    await handleFocusDate(ymd);
    appliedFocusIdRef.current = String(focusEventId);
  }, [focusEventId, handleFocusDate]);

  useFocusEffect(
    React.useCallback(() => {
      setFocusHandled((prev) => (prev ? false : prev));
      focusByEventId();
      return () => {};
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [focusEventId, focusByEventId])
  );

  // Refresh when teams change
  useEffect(() => {
    (async () => {
      if (!coachTeams.length) return;
      await refreshMonthDots(visibleMonth);
      await refreshDayList(selectedDate);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coachTeams]);

  /** Handle month change in calendar */
  async function onMonthChange(m: CalendarDate) {
    setVisibleMonth(m.dateString);
    await refreshMonthDots(m.dateString, selectedDate, hasSelection);
  }

  /** Handle day press in calendar */
  async function onDayPress(d: CalendarDate) {
    setSelectedDate(d.dateString);
    if (monthKey(d.dateString) !== monthKey(visibleMonth)) {
      setVisibleMonth(d.dateString);
    }
    setHasSelection(true);
    await refreshDayList(d.dateString);
    await refreshMonthDots(d.dateString, d.dateString, true);
  }

  /** Open Android time picker with validation */
  function openTimePicker(field: "start" | "end") {
    const initial = field === "start" ? startTime : endTime;
    DateTimePickerAndroid.open({
      value: initial,
      mode: "time",
      is24Hour: false,
      onChange: (_, selected) => {
        if (!selected) return;

        if (field === "start") {
          // If start >= end, adjust end time to 1 hour later
          if (selected >= endTime) {
            const newEnd = new Date(selected.getTime() + ONE_HOUR);
            setEndTime(newEnd);
          }
          setStartTime(selected);
        } else {
          // Prevent invalid end time earlier than start
          if (selected <= startTime) {
            Alert.alert("Invalid time", "End time must be after start time.");
            return;
          }
          setEndTime(selected);
        }
      },
    });
  }

  /** Open Add Session modal */
  function openAdd() {
    setIsEditing(false);
    setEditingSessionId(null);
    setDraftDate(selectedDate);
    setTitle("");
    setStartTime(new Date());
    setEndTime(new Date(Date.now() + ONE_HOUR));
    setLocation("");
    setNotes("");
    setOpen(true);
  }

  /** Open Edit Session modal */
  function openEdit(s: DaySession) {
    setIsEditing(true);
    setEditingSessionId(s.id);
    setDraftDate(toLocalYmd(s.startAt));
    setTitle(s.title || "");
    setStartTime(new Date(s.startAt));
    setEndTime(new Date(s.endAt));
    setLocation(s.location || "");
    setNotes(s.coachNote || "");
    setSelectedTeamId(s.teamId || null);
    setOpen(true);
  }

  /** Save a session (create or update) */
  async function saveSession() {
    if (!createdBy) return Alert.alert("Error", "User not signed in.");
    const cleanTitle = (title ?? "").trim();
    if (!cleanTitle) return Alert.alert("Please add a title.");
    if (!selectedTeamId)
      return Alert.alert("Please select a team for this session.");

    const start = parseYmd(draftDate);
    start.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);
    const end = parseYmd(draftDate);
    end.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);
    if (end <= start)
      return Alert.alert("End time must be after start time.");

    const teamNameSafe =
      coachTeams.find((t) => t.id === selectedTeamId)?.name ??
      selectedTeamId ??
      "Unknown";
    const teamColorSafe =
      coachTeams.find((t) => t.id === selectedTeamId)?.color ?? "#999999";

    try {
      if (isEditing && editingSessionId) {
        await updateTeamSessionDoc(editingSessionId, {
          teamId: selectedTeamId,
          teamName: teamNameSafe,
          teamColor: teamColorSafe,
          title: cleanTitle,
          cardTitle: cleanTitle,
          startAt: start,
          endAt: end,
          location: (location ?? "").trim(),
          coachNote: (notes ?? "").trim(),
          createdBy,
        });
      } else {
        await createTeamSessionDoc({
          teamId: selectedTeamId,
          teamName: teamNameSafe,
          teamColor: teamColorSafe,
          title: cleanTitle,
          cardTitle: cleanTitle,
          startAt: start,
          endAt: end,
          location: (location ?? "").trim(),
          coachNote: (notes ?? "").trim(),
          createdBy,
        });
      }

      setOpen(false);
      await refreshDayList(selectedDate);
      await refreshMonthDots(visibleMonth, selectedDate, true);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 1500);
    } catch (e: any) {
      console.error(e);
      Alert.alert("Failed to save", e?.message ?? String(e));
    }
  }

  /** Delete a session */
  async function askDelete(s: DaySession) {
    Alert.alert("Delete this session?", "This will remove it for all coaches.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        onPress: async () => {
          try {
            await deleteTeamSessionDoc(s.id);
            await refreshDayList(selectedDate);
            await refreshMonthDots(visibleMonth, selectedDate, true);
          } catch (e: any) {
            console.error(e);
            Alert.alert("Delete failed", e?.message ?? String(e));
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.topRow}>
        <Text style={styles.screenTitle}>Calendar</Text>
        <TouchableOpacity onPress={openAdd} style={styles.addBtn}>
          <Text style={styles.addBtnText}>Add Session</Text>
        </TouchableOpacity>
      </View>

      <MyCalendar
        key={monthKey(visibleMonth)}
        current={visibleMonth}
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

      {/* Daily session list */}
      <View style={{ marginTop: 12 }}>
        <Text style={styles.dayHeader}>
          {parseYmd(selectedDate).toLocaleDateString(undefined, {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
          {sessions.length
            ? ` • ${sessions.length} session${sessions.length > 1 ? "s" : ""}`
            : ""}
        </Text>

        {sessions.length ? (
          <ScrollView
            style={{ maxHeight: 360 }}
            contentContainerStyle={{ paddingBottom: 8 }}
          >
            {sessions.map((s) => (
              <View key={s.id} style={styles.dayCard}>
                <View style={[styles.cardRow, styles.rowFix]}>
                  <Text
                    style={[
                      styles.textFix,
                      { fontWeight: "600", fontSize: 18, marginBottom: 4 },
                    ]}
                  >
                    {s.title || "Session"}
                  </Text>
                </View>

                <View style={[styles.cardRow, styles.rowFix]}>
                  <MaterialCommunityIcons
                    name="account-group"
                    size={14}
                    color={s.teamColor ?? "#031926"}
                    style={styles.iconFix}
                  />
                  <Text style={styles.textFix}>{s.teamName ?? "No Team"}</Text>
                </View>

                <View style={[styles.cardRow, styles.rowFix]}>
                  <MaterialCommunityIcons
                    name="clock-time-four-outline"
                    size={14}
                    style={styles.iconFix}
                  />
                  <Text>
                    {s.startAt.toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    })}{" "}
                    -{" "}
                    {s.endAt.toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    })}{" "}
                    ({diffMinutes(s.startAt, s.endAt)} mins)
                  </Text>
                </View>

                {!!s.location && (
                  <View style={[styles.cardRow, styles.rowFix]}>
                    <MaterialCommunityIcons
                      name="map-marker"
                      size={14}
                      color="#031926"
                      style={styles.iconFix}
                    />
                    <Text style={[styles.textFix, styles.textPadRight40]}>
                      {s.location}
                    </Text>
                  </View>
                )}

                {!!s.coachNote && (
                  <View style={[styles.cardRow, styles.rowFix]}>
                    <MaterialCommunityIcons
                      name="note-text-outline"
                      size={14}
                      color="#031926"
                      style={styles.iconFix}
                    />
                    <Text style={[styles.textFix, styles.textPadRight40]}>
                      {s.coachNote}
                    </Text>
                  </View>
                )}

                <View style={styles.actionRow}>
                  <TouchableOpacity onPress={() => askDelete(s)} style={[styles.actionBtn, styles.deleteBtn]}>
                    <Text style={[styles.actionText, { color: "#ffffff" }]}>Delete Session</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => openEdit(s)} style={[styles.actionBtn, styles.editBtn]}>
                    <Text style={[styles.actionText, { color: "#468189" }]}>Edit Session</Text>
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
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
              <MaterialCommunityIcons name="calendar-month-outline" size={20} color="#031926" style={{ marginRight: 6 }} />
              <Text style={styles.lineLeft}>
                {weekdayName(parseYmd(draftDate))},{" "}
                {parseYmd(draftDate).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
              </Text>
            </View>

            <View style={{ flexDirection: "row", marginBottom: 4 }}>
              <Text style={[styles.timeHalf, { marginLeft: 4 }]}>Start Time</Text>
              <View style={{ width: 12 }} />
              <Text style={[styles.timeHalf, { marginLeft: 30 }]}>End Time</Text>
            </View>

            {/* time pickers */}
            <View style={styles.inputRow}>
              <TouchableOpacity onPress={() => openTimePicker("start")} style={[styles.input]}>
                <Text>{startTime.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</Text>
              </TouchableOpacity>
              <Text style={styles.timeDash}> — </Text>
              <TouchableOpacity onPress={() => openTimePicker("end")} style={[styles.input]}>
                <Text>{endTime.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</Text>
              </TouchableOpacity>
            </View>
            <Text style={{ textAlign: "right", marginTop: 4, marginRight: 4 }}>
              Duration: {diffMinutes(startTime, endTime)} mins
            </Text>

            {/* teams */}
            {loadingTeams && <Text style={{ color: "#888", marginTop: 6, marginLeft: 12 }}>Loading teams…</Text>}
            {teamLoadError && <Text style={{ color: "#c00", marginTop: 6, marginLeft: 12 }}>Failed to load teams: {teamLoadError}</Text>}

            <TeamChips teams={coachTeams} value={selectedTeamId} onChange={(id) => setSelectedTeamId(id)} />

            <View style={[styles.sectionDivider, { marginTop: 14 }]} />

            {/* location */}
            <View style={[styles.inputRow, { marginTop: 15 }]}>
              <View style={{ width: 110, flexDirection: "row", alignItems: "center" }}>
                <MaterialCommunityIcons name="map-marker" size={18} color="#031926" style={{ marginRight: 3 }} />
                <Text style={{ color: "#031926" }}>Add location</Text>
              </View>
              <TextInput placeholder="Add a location" value={location} onChangeText={setLocation} style={styles.input} />
            </View>

            {/* notes */}
            <View style={styles.inputRow}>
              <View style={{ width: 110, flexDirection: "row", alignItems: "center" }}>
                <MaterialCommunityIcons name="note-text-outline" size={18} color="#031926" style={{ marginRight: 4 }} />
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
          <Text style={{ color: "#ffffff", fontWeight: "600" }}>The session has been saved</Text>
        </View>
      )}
    </View>
  );
}