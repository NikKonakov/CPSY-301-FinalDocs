import React, { useState, useEffect } from "react";
import { Text, View, Alert, Modal, TextInput, TouchableOpacity, ScrollView } from "react-native";
import { Calendar as MyCalendar } from "react-native-calendars";
import * as DeviceCalendar from "expo-calendar";
import styles from "../../styles/calendar.styles";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
// Removed unused date/time helpers after switching to DateTimePickerAndroid
// Removed recurrence helpers. Maybe add back later.
import {
  toLocalYmd,
  parseYmd,
  firstDayOfMonth,
  lastDayOfMonth,
  startOfDayYmd,
  endOfDayYmd,
} from "../../lib/date-helper";
import {
  weekdayName,
  DOTS,
} from "../../lib/time-helper";
import { MaterialCommunityIcons } from "@expo/vector-icons";

// Reference: https://docs.expo.dev/versions/latest/sdk/calendar/

type CalendarDate = {
  dateString: string; //YYYY-MM-DD
  day: number;
  month: number;
  year: number;
  timestamp: number;
};

// get duration of training session in minutes
function diffMinutes(a: Date, b: Date) {
  // when b-a is negative, return 0. ms to mins and rounded
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / 60000));
}

// time constants in milliseconds
const ONE_SECOND = 1000;
const ONE_MINUTE = 60 * ONE_SECOND;
const ONE_HOUR = 60 * ONE_MINUTE;

export default function CalendarScreen() {
  const TODAY = toLocalYmd(new Date());

  const [calendarId, setCalendarId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(TODAY);
  const [hasSelection, setHasSelection] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState<string>(TODAY);
  const [marked, setMarked] = useState<Record<string, any>>({});
  const [eventsForDay, setEventsForDay] = useState<DeviceCalendar.Event[]>([]);

  // add/edit pop up modal
  const [open, setOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);

  const [draftDate, setDraftDate] = useState<string>(TODAY);

  const [title, setTitle] = useState("");

  const [startTime, setStartTime] = useState<Date>(new Date());
  const [endTime, setEndTime] = useState<Date>(new Date(Date.now() + ONE_HOUR)); // default to 1 hour later

  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");

  const [savedBanner, setSavedBanner] = useState(false); // show "Saved" banner for 1.5s

  // calendar initial load
  useEffect(() => {
    async function initCalendar(){
      // get permission and choose a calendar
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
      const calendars = await DeviceCalendar.getCalendarsAsync(DeviceCalendar.EntityTypes.EVENT);
      if (!calendars) {
        Alert.alert("No calendars found.");
        return;
      }
      const writable = calendars.filter((c) => c.allowsModifications); // filter writable only from all calendars
      const chosen = writable[0]?.id || calendars[0].id; // choose writable but if none, pick first (read-only)
      setCalendarId(chosen);

      await refreshMonthDots(chosen, visibleMonth, selectedDate, hasSelection);
      await refreshDayList(chosen, selectedDate);
    }
    initCalendar();
  }, []); // empty dependency, run once

  // get dots for the month, and highlight selected day
  async function refreshMonthDots(
    calId: string,
    yyyyMmDd: string,
    highlightedDate?: string,
    selectedOn?: boolean
  ) {
    const start = firstDayOfMonth(yyyyMmDd);
    const end = lastDayOfMonth(yyyyMmDd);
    const events = await DeviceCalendar.getEventsAsync([calId], start, end); // get all events in the range

    const counts = new Map<string, number>(); // get count of events per day
    for (const event of events) {
      const day = toLocalYmd(new Date(event.startDate));
      counts.set(day, (counts.get(day) ?? 0) + 1);
    }

    const next: Record<string, any> = {};
    counts.forEach((count, day) => { // count: number of events on that day
      const dots = Array.from({ length: Math.min(count, DOTS.length) }, (_, i) => DOTS[i]); // up to DOTS length
      next[day] = { marked: true, dots };
    });

    const on = selectedOn ?? hasSelection;
    const sel = on ? (highlightedDate ?? selectedDate) : TODAY;
    if (sel) {
      next[sel] = {
        ...(next[sel] || {}),
        selected: true,
        selectedColor: "#468189",
        selectedTextColor: "#ffffff",
      };
    }
    setMarked(next);
  }

  // get events for a specific day
  async function refreshDayList(calId: string, yyyyMmDd: string) {
    const s = startOfDayYmd(yyyyMmDd);
    const e = endOfDayYmd(yyyyMmDd);
    const events = await DeviceCalendar.getEventsAsync([calId], s, e);
    events.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    setEventsForDay(events);
  }

  // change month in calendar view
  async function onMonthChange(m: CalendarDate) {
    setVisibleMonth(m.dateString);
    if (calendarId) await refreshMonthDots(calendarId, m.dateString, selectedDate, hasSelection);
  }

  // select a day in calendar view
  // when clicked, show the event list and highlight the day
  async function onDayPress(d: CalendarDate) {
    setSelectedDate(d.dateString);
    setHasSelection(true);
    if (calendarId) {
      await refreshDayList(calendarId, d.dateString);
      await refreshMonthDots(calendarId, visibleMonth, d.dateString, true);
    }
  }

  function openAdd() {
    setIsEditing(false);
    setEditingEventId(null);

    setDraftDate(selectedDate);
    setTitle("");

    setStartTime(new Date());
    setEndTime(new Date(Date.now() + 60 * 60 * 1000)); // default to 1 hour later

    setLocation("");
    setNotes("");
    setOpen(true); // open add event modal
  }

  function openEdit(event: DeviceCalendar.Event) {
    setIsEditing(true);
    setEditingEventId(event.id);

    setDraftDate(toLocalYmd(new Date(event.startDate)));
    setTitle(event.title || "");

    // store actual Date objects
    setStartTime(new Date(event.startDate));
    setEndTime(new Date(event.endDate));

    setLocation(event.location || "");
    setNotes(event.notes || "");

    setOpen(true); // open edit event modal
  }

  // ---- Android pickers ----
  function openTimePicker(field: "start" | "end") {
    const initial = field === "start" ? startTime : endTime;
    DateTimePickerAndroid.open({
      value: initial,
      mode: "time",
      is24Hour: false,
      onChange: (_e, selected) => {
        if (!selected) return;
        if (field === "start") setStartTime(selected);
        else setEndTime(selected);
      },
    });
  }

  // ---- create or update event (no recurrence) ----
  async function saveSession() {
    if (!calendarId) return;
    if (!title) return Alert.alert("Please add a title.");

    const start = parseYmd(draftDate);
    start.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);

    const end = parseYmd(draftDate);
    end.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);

    if (end <= start) return Alert.alert("End time must be after start time.");

    try {
      if (isEditing && editingEventId) {
        // single event update only
        await DeviceCalendar.updateEventAsync(editingEventId, {
          title,
          startDate: start,
          endDate: end,
          location: location || undefined,
          notes: notes || undefined,
        });
      } else {
        // create a single event only
        await DeviceCalendar.createEventAsync(calendarId, {
          title,
          startDate: start,
          endDate: end,
          location: location || undefined,
          notes: notes || undefined,
        });
      }

      // post-save refresh & banner
      setOpen(false);
      await refreshDayList(calendarId!, selectedDate);
      await refreshMonthDots(calendarId!, visibleMonth, selectedDate, true);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 1500);
    } catch (e: any) {
      console.error(e);
      Alert.alert("Failed to save", e?.message ?? String(e));
    }
  }

  // ---- delete (no recurrence scope) ----
  async function askDelete(event: DeviceCalendar.Event) {
    if (!calendarId) return;
    Alert.alert(
        "Delete this session?",
        "This will remove it from your calendar.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: async () => {
              try {
                await DeviceCalendar.deleteEventAsync(event.id);
                await refreshDayList(calendarId!, selectedDate);
                await refreshMonthDots(calendarId!, visibleMonth, selectedDate, true);
              } catch (e: any) {
                console.error(e);
                Alert.alert("Delete failed", e?.message ?? String(e));
              }
            },
          },
        ]
      );
    }

  // ----- render -----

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
        current={selectedDate}
        onDayPress={onDayPress}
        onMonthChange={onMonthChange}
        markedDates={marked}
        markingType="multi-dot"
        enableSwipeMonths
        theme={{
          selectedDayBackgroundColor: "#468189",
          selectedDayTextColor: "#ffffff",
          arrowColor: "#468189",
          monthTextColor: "#031926",
          textDayFontWeight: "500",
        }}
      />

      {/* session list of selected date */}
      <View style={{ marginTop: 12 }}>
        {/* header: date + session count */}
        <Text style={styles.dayHeader}>
          {parseYmd(selectedDate).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}
          {eventsForDay.length ? ` • ${eventsForDay.length} session${eventsForDay.length > 1 ? "s" : ""}` : ""}
        </Text>

        {eventsForDay.length ? (
          // list of sessions for the day
          <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={{ paddingBottom: 8 }}>
            {eventsForDay.map((event) => (
              //  id + startDate to make key unique even if same event is shown multiple times
              <View key={`${event.id}-${event.startDate}`} style={styles.dayCard}>
                <Text style={styles.cardTitle}>{event.title || "Untitled"}</Text>
                <Text style={styles.cardRow}>
                  {/* temporary emojis for now. Will update the icons later */}
                  🔵 {new Date(event.startDate).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} - {new Date(event.endDate).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} (
                  {diffMinutes(new Date(event.startDate), new Date(event.endDate))} mins)
                </Text>
                {!!event.location && <Text style={styles.cardRow}>📍 {event.location}</Text>}
                {!!event.notes && <Text style={styles.cardRow}>📝 {event.notes}</Text>}

                <View style={styles.actionRow}>
                  <TouchableOpacity onPress={() => askDelete(event)} style={[styles.actionBtn, styles.deleteBtn]}>
                    <Text style={[styles.actionText, { color: "#ffffff" }]}>Delete Session</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => openEdit(event)} style={[styles.actionBtn, styles.editBtn]}>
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
          {/* header with cancel and save buttons */}
          <View style={styles.sheetHeader}>
            <TouchableOpacity onPress={() => setOpen(false)}>
              <Text style={styles.cancel}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={saveSession}>
              <Text style={styles.save}>Save</Text>
            </TouchableOpacity>
          </View>

          {/* Title input */}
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

          {/* inline month picker */}
          <MyCalendar
            current={draftDate}
            onDayPress={(d: CalendarDate) => setDraftDate(d.dateString)}
            markedDates={{
              [draftDate]: { selected: true, selectedColor: "#468189", selectedTextColor: "#ffffff" },
            }}
            enableSwipeMonths
            theme={{
              selectedDayBackgroundColor: "#468189",
              selectedDayTextColor: "#031926",
              arrowColor: "#468189",
            }}
          />

          {/* details */}
          <View style={styles.fieldBlock}>
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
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
              <Text style={[styles.timeHalf, { marginLeft: 4 }]}>Start Time</Text>
              <View style={{ width: 12 }} />
              <Text style={[styles.timeHalf, { marginLeft: 30 }]}>End Time</Text>
            </View>

            {/* Start/End time pickers */}
            <View style={styles.inputRow}>
              <TouchableOpacity onPress={() => openTimePicker("start")} style={[styles.input]}> 
                <Text>{startTime.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</Text>
              </TouchableOpacity>
              <Text style={styles.timeDash}> — </Text>
              <TouchableOpacity onPress={() => openTimePicker("end")} style={[styles.input]}> 
                <Text>{endTime.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</Text>
              </TouchableOpacity>
            </View>
            <Text style={{ textAlign: "right", marginTop: 4, marginRight: 4 }}>Duration: {diffMinutes(startTime, endTime)} mins</Text>

            <View style={[styles.sectionDivider, { marginTop: 14 }]} />

            {/* Add location */}
            <View style={[styles.inputRow, { marginTop: 15 }]}> 
              <View style={{ width: 110, flexDirection: "row", alignItems: "center" }}>
                <MaterialCommunityIcons name="map-marker" size={18} color="#031926" style={{ marginRight: 3 }} />
                <Text style={{ color: "#031926" }}>Add location</Text>
              </View>

              <TextInput
                placeholder="Add a location"
                value={location}
                onChangeText={setLocation}
                style={styles.input}
              />
            </View>

            {/* Add note */}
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
