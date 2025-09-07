import React, { useState, useEffect } from "react";
import { Text, View, Alert, Modal, TextInput, TouchableOpacity, ScrollView } from "react-native";
import { Calendar as MyCalendar } from "react-native-calendars";
import * as DeviceCalendar from "expo-calendar";
import styles from "../../styles/calendar.styles";
import {
  isoDayLocal,
  parseYmd,
  firstDayOfMonth,
  lastDayOfMonth,
  startOfDayYmd,
  endOfDayYmd,
} from "../../lib/date-helper";
import {
  isTime12h,
  normalizeTime12h,
  adjustMinutes12h,
  toggleAmPm,
  combineDateAndTime12h,
  formatTime12h,
  weekdayName,
  durationMinutes,
  durationMs,
  withEnd,
  addDays,
  weeksToDays,
  DOTS,
} from "../../lib/time-helper";
import { getRecurringEventBounds, createWeeklySeries, type SeriesScope } from "../../lib/recurrence";

// Reference: https://docs.expo.dev/versions/latest/sdk/calendar/

type CalendarDate = {
  dateString: string; //YYYY-MM-DD
  day: number;
  month: number;
  year: number;
  timestamp: number;
};


// ----------------- screen -----------------
export default function CalendarScreen() {
  const TODAY = isoDayLocal(new Date());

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
  const [editingEventStart, setEditingEventStart] = useState<Date | null>(null);
  const [editingHasRecurrence, setEditingHasRecurrence] = useState(false);
  const [editingInterval, setEditingInterval] = useState<number>(1);

  const [draftDate, setDraftDate] = useState<string>(TODAY);

  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("7:30 AM");
  const [endTime, setEndTime] = useState("9:00 AM");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");

  const [repeatOn, setRepeatOn] = useState(false);
  const [repeatEveryWeeks, setRepeatEveryWeeks] = useState("1"); // default to 1 week
  const [repeatUntil, setRepeatUntil] = useState(TODAY);

  const [savedBanner, setSavedBanner] = useState(false); // show "Saved" banner for 1.5s

  // Delete scope modal
  const [deleteScopeOpen, setDeleteScopeOpen] = useState(false);
  const [pendingDeleteEvent, setPendingDeleteEvent] = useState<DeviceCalendar.Event | null>(null);

  // Edit scope modal
  const [editScopeOpen, setEditScopeOpen] = useState(false);

  // calendar initial load
  useEffect(() => { // cant make useEffect async directly
    (async () => {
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
      if (!calendars || calendars.length === 0) {
        Alert.alert("No calendars found", "Add a calendar to your device.");
        return;
      }
      const writable = calendars.filter((c) => c.allowsModifications); // filter writable only from all calendars
      const chosen = writable[0]?.id || calendars[0].id; // choose writable but if none, pick first (read-only)
      setCalendarId(chosen);

      await refreshMonthDots(chosen, visibleMonth, selectedDate, hasSelection);
      await refreshDayList(chosen, selectedDate);
    })(); // IIFE
  }, []); // dependency array empty: run once

  // ---- refresh data ----
  async function refreshMonthDots(
    calId: string,
    yyyyMmDd: string,
    selectedOverride?: string,
    selectedOn?: boolean
  ) {
    const start = firstDayOfMonth(yyyyMmDd);
    const end = lastDayOfMonth(yyyyMmDd);
    const events = await DeviceCalendar.getEventsAsync([calId], start, end);

    const counts = new Map<string, number>(); // get count of events per day
    for (const event of events) {
      if (!event.startDate) continue;
      const day = isoDayLocal(new Date(event.startDate));
      counts.set(day, (counts.get(day) ?? 0) + 1);
    }

    const next: Record<string, any> = {};
    counts.forEach((count, day) => { // count: number of events on that day
      const dots = Array.from({ length: Math.min(count, DOTS.length) }, (_, i) => DOTS[i]); // length of array is smaller of count or DOTS.length. Now 3 colors max
      next[day] = { marked: true, dots };
    });

    const sel = selectedOverride ?? selectedDate;
    const on = selectedOn ?? hasSelection;
    if (on && sel) { // if there is a selected day and a valid selected date
      next[sel] = {
        ...(next[sel] || {}), // keep existing date data whle adding selected day styling
        selected: true,
        selectedColor: "#468189",
        selectedTextColor: "#fff",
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
    setEditingEventStart(null);
    setEditingHasRecurrence(false);
    setEditingInterval(1);

    setDraftDate(selectedDate);
    setTitle("");
    setStartTime("7:30 AM");
    setEndTime("9:00 AM");
    setLocation("");
    setNotes("");
    setRepeatOn(false);
    setRepeatEveryWeeks("1");
    setRepeatUntil(selectedDate);
    setOpen(true); // open add event modal
  }

  function openEdit(event: DeviceCalendar.Event) {
    setIsEditing(true);
    setEditingEventId(event.id);
    setEditingEventStart(new Date(event.startDate));
    setEditingHasRecurrence(!!event.recurrenceRule); // true if has recurrence
    setEditingInterval(event.recurrenceRule?.interval ?? 1);

    setDraftDate(isoDayLocal(new Date(event.startDate)));
    setTitle(event.title || "");

    // AM/PM format
    setStartTime(formatTime12h(event.startDate));
    setEndTime(formatTime12h(event.endDate));

    setLocation(event.location || "");
    setNotes(event.notes || "");

    setRepeatOn(!!event.recurrenceRule);
    setRepeatEveryWeeks(String(event.recurrenceRule?.interval ?? 1));
    setRepeatUntil(
      isoDayLocal(event.recurrenceRule?.endDate ? new Date(event.recurrenceRule.endDate) : new Date(event.endDate))
    ); // if no endDate, default to event endDate

    setOpen(true); // open edit event modal
  }

  // ---- create or update event ----
  async function saveSession() {
    if (!calendarId) return;
    if (!title) return Alert.alert("Please add a title.");

    // normalize input, h:mm AM/PM
    const startT = normalizeTime12h(startTime);
    const endT = normalizeTime12h(endTime);

    // validate time format
    // will update later. maybe slider or picker?
    if (!isTime12h(startT) || !isTime12h(endT)) {
      return Alert.alert("Time format", "Use h:mm AM/PM (e.g., 7:30 AM)");
    }

    const start = combineDateAndTime12h(draftDate, startT);
    const end = combineDateAndTime12h(draftDate, endT);
    if (end <= start) return Alert.alert("End time must be after start time.");

    try {
      if (isEditing && editingEventId) {
        if (editingHasRecurrence) {
          // if recurring, open scope modal
          setEditScopeOpen(true);
        } else {
          // if a single event, update directly
          await DeviceCalendar.updateEventAsync(editingEventId, {
            title,
            startDate: start,
            endDate: end,
            location: location || undefined,
            notes: notes || undefined,
          });
          await handlePostSave(); // refresh UI and close modal
        }
      } else {
        // if creating a new event
        if (repeatOn) {
          // if repeat is on, create a weekly series
          const n = Math.max(1, Number(repeatEveryWeeks) || 1);
          await createWeeklySeries({
            calId: calendarId,
            title,
            startDate: start,
            endDate: end,
            interval: n,
            until: parseYmd(repeatUntil),
            location,
            notes,
          });
        } else {
          // if repeat is off, create a single event
          await DeviceCalendar.createEventAsync(calendarId, {
            title,
            startDate: start,
            endDate: end,
            location: location || undefined,
            notes: notes || undefined,
          });
        }
        await handlePostSave(); // refresh UI and close modal
      }
    } catch (e: any) {
      console.error(e);
      Alert.alert("Failed to save", e?.message ?? String(e)); // when message is null or undefined use String(e)
    }

    async function handlePostSave() {
      setOpen(false); // close modal after save
      await refreshDayList(calendarId!, selectedDate); // refresh event list for selected day
      await refreshMonthDots(calendarId!, visibleMonth, selectedDate, true); // refresh dots and highlight selected day
      
      // show saved banner for 1.5s
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 1500);
    }
  }

  /**
   * edit a recurring event with scope via split & recreate strategy
   * because expo-calendar does not support edit/delete with recurring event scope directly
   */
  async function editWithScope(scope: SeriesScope) {
    if (!calendarId || !editingEventId) return;

    // normalize input, h:mm AM/PM
    const editedStart = combineDateAndTime12h(draftDate, normalizeTime12h(startTime));
    const editedEnd = combineDateAndTime12h(draftDate, normalizeTime12h(endTime));

    try {
      const original = eventsForDay.find((e) => e.id === editingEventId) as DeviceCalendar.Event | undefined; // find original event from list if available
      const instStart = editingEventStart || new Date(original?.startDate || editedStart);
      const instEndOriginal = original?.endDate ? new Date(original.endDate) : editedEnd;
      const originalDurationMS = durationMs(instStart, instEndOriginal); // calculate original duration in ms

      // get recurring event bounds from original or editing info
      const defaultEvent = original || ({ id: editingEventId, startDate: instStart, endDate: instEndOriginal, recurrenceRule: { interval: editingInterval } } as any);
      const { firstStart, interval, until } = await getRecurringEventBounds(calendarId, defaultEvent as DeviceCalendar.Event);
      const defaultInterval = editingInterval || interval || 1;

      // delete the original event (single or series)
      await DeviceCalendar.deleteEventAsync(editingEventId);

      const baseTitle = title || original?.title || "";
      const baseLoc = (location || original?.location || "");
      const baseNotes = (notes || original?.notes || "");

      if (scope === "ONE") {
        // rebuild the past series (firstStart to day before this event)
        if (firstStart.getTime() < instStart.getTime()) {
          await createWeeklySeries({
            calId: calendarId,
            title: baseTitle,
            startDate: firstStart,
            endDate: withEnd(firstStart, originalDurationMS),
            interval: defaultInterval,
            until: addDays(instStart, -1), // ends day before this event
            location: baseLoc,
            notes: baseNotes,
          });
        }

        // create the edited single event for "this only"
        await DeviceCalendar.createEventAsync(calendarId, {
          title: baseTitle,
          startDate: editedStart,
          endDate: editedEnd,
          location: baseLoc || undefined,
          notes: baseNotes || undefined,
        });

        // rebuild the future series (day after this event to until)
        const nextStart = addDays(instStart, weeksToDays(defaultInterval));
        if (!until || nextStart.getTime() <= new Date(until).getTime()) {
          await createWeeklySeries({
            calId: calendarId,
            title: baseTitle,
            startDate: nextStart,
            endDate: withEnd(nextStart, originalDurationMS),
            interval: defaultInterval,
            until: until ? new Date(until) : undefined,
            location: baseLoc,
            notes: baseNotes,
          });
        }
      } else if (scope === "THIS_AND_FUTURE") {
        // rebuild the past series only (up to the day before this event)
        if (firstStart.getTime() < instStart.getTime()) {
          await createWeeklySeries({
            calId: calendarId,
            title: baseTitle,
            startDate: firstStart,
            endDate: withEnd(firstStart, originalDurationMS),
            interval: defaultInterval,
            until: addDays(instStart, -1),
            location: baseLoc,
            notes: baseNotes,
          });
        }

        // from this event forward, create a new edited series
        await createWeeklySeries({
          calId: calendarId,
          title: baseTitle,
          startDate: editedStart,
          endDate: editedEnd,
          interval: defaultInterval,
          until: until ? new Date(until) : undefined,
          location: baseLoc,
          notes: baseNotes,
        });
      } else {
        // scope === "ALL"
        // create a single new series with edits
        await createWeeklySeries({
          calId: calendarId,
          title: baseTitle,
          startDate: editedStart,
          endDate: editedEnd,
          interval: defaultInterval,
          until: until ? new Date(until) : undefined,
          location: baseLoc,
          notes: baseNotes,
        });
      }

      // close modals and refresh UI
      setEditScopeOpen(false);
      setOpen(false);

      await refreshDayList(calendarId, selectedDate);
      await refreshMonthDots(calendarId, visibleMonth, selectedDate, true);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 1500);
    } catch (e: any) {
      console.error(e);
      Alert.alert("Edit failed", e?.message ?? String(e));
    }
  }

  // ---- delete modal ----
  function askDelete(event: DeviceCalendar.Event) {
    if (!event.recurrenceRule) { // single event, delete directly
      deleteWithScope(event, "ALL");
    } else {
      setPendingDeleteEvent(event);
      setDeleteScopeOpen(true);
    }
  }

  async function deleteWithScope(event: DeviceCalendar.Event, scope: SeriesScope) {
    if (!calendarId) return;
    try {
      if (!event.recurrenceRule || scope === "ALL") { // if no occurrence or deleting all, delete directly
        await DeviceCalendar.deleteEventAsync(event.id);
      } else {
        try {
          await DeviceCalendar.deleteEventAsync(event.id, {
            instanceStartDate: new Date(event.startDate),
            futureEvents: scope !== "ONE", // true: THIS_AND_FUTURE
          });
        } catch {
          // delete the whole series
          // recreate one or two series that represent the before and/or after parts
          const instStart = new Date(event.startDate);
          const instEnd = new Date(event.endDate);
          const originalDurationMS = durationMs(instStart, instEnd);
          const { firstStart, until } = await getRecurringEventBounds(calendarId, event);

          await DeviceCalendar.deleteEventAsync(event.id);

          const baseInterval = event.recurrenceRule?.interval ?? 1;
          const baseTitle = event.title || "";
          const baseLoc = event.location || "";
          const baseNotes = event.notes || "";

          if (scope === "ONE") {
            // recreate the before segment if there were occurrences before the one being deleted
            if (firstStart.getTime() < instStart.getTime()) {
              await createWeeklySeries({
                calId: calendarId,
                title: baseTitle,
                startDate: firstStart,
                endDate: withEnd(firstStart, originalDurationMS),
                interval: baseInterval,
                until: addDays(instStart, -1), // the day before the deleted event
                location: baseLoc,
                notes: baseNotes,
              });
            }

            // recreate the after segment if there were occurrences after the one being deleted
            const nextStart = addDays(instStart, weeksToDays(baseInterval));
            if (!until || nextStart.getTime() <= new Date(until).getTime()) {
              await createWeeklySeries({
                calId: calendarId,
                title: baseTitle,
                startDate: nextStart,
                endDate: withEnd(nextStart, originalDurationMS),
                interval: baseInterval,
                until: until ? new Date(until) : undefined, // keep the original 'until' if any
                location: baseLoc,
                notes: baseNotes,
              });
            }
          } else if (scope === "THIS_AND_FUTURE") {
            // for THIS_AND_FUTURE
            // keep only before segment
            // no after segment
            if (firstStart.getTime() < instStart.getTime()) {
              await createWeeklySeries({
                calId: calendarId,
                title: baseTitle,
                startDate: firstStart,
                endDate: withEnd(firstStart, originalDurationMS),
                interval: baseInterval,
                until: addDays(instStart, -1),
                location: baseLoc,
                notes: baseNotes,
              });
            }
          }
        }
      }

      // close modal and refresh UI
      setDeleteScopeOpen(false);
      setPendingDeleteEvent(null);

      await refreshDayList(calendarId, selectedDate);
      await refreshMonthDots(calendarId, visibleMonth, selectedDate, true);
    } catch (e: any) {
      console.error(e);
      Alert.alert("Delete failed", e?.message ?? String(e));
    }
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
          todayTextColor: "#468189",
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
          { // locale undefined -> use device locale
            // https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toLocaleDateString
          parseYmd(selectedDate).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}
          { // handle plural "s"
          eventsForDay.length ? ` • ${eventsForDay.length} session${eventsForDay.length > 1 ? "s" : ""}` : ""}
        </Text>

        {eventsForDay.length ? (
          // list of sessions for the day
          <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={{ paddingBottom: 8 }}>
            {eventsForDay.map((event) => (
              //  id + startDate to make key unique even if same event is shown multiple times due to recurrence
              <View key={`${event.id}-${event.startDate}`} style={styles.dayCard}>
                <Text style={styles.cardTitle}>{event.title || "Untitled"}</Text>
                <Text style={styles.cardRow}>
                  {/* temporary emojis for now. Will update the icons later */}
                  🔵 {formatTime12h(event.startDate)} - {formatTime12h(event.endDate)} (
                  {durationMinutes(new Date(event.startDate), new Date(event.endDate))} mins)
                </Text>
                {!!event.location && <Text style={styles.cardRow}>📍 {event.location}</Text>}
                {!!event.notes && <Text style={styles.cardRow}>📝 {event.notes}</Text>}

                {/* NEED TO UPDATE: add alert for deleting*/}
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
              todayTextColor: "#468189",
              selectedDayBackgroundColor: "#468189",
              selectedDayTextColor: "#031926",
              arrowColor: "#468189",
            }}
          />

          {/* details */}
          {/* UPDATE UI LATER !! */}
          <View style={styles.fieldBlock}>
            <Text style={styles.lineLeft}>
              📅 {weekdayName(draftDate)}, {parseYmd(draftDate).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
            </Text>

            {/* Start time row */}
            <View style={styles.inputRow}>
              <Text style={styles.label}>Start</Text>
              <TextInput
                placeholder="7:30 AM"
                value={startTime}
                onChangeText={(t) => setStartTime(normalizeTime12h(t))}
                onEndEditing={() => setStartTime((t) => normalizeTime12h(t))}
                style={styles.input}
              />
              <TouchableOpacity onPress={() => setStartTime((t) => adjustMinutes12h(t, -15))} style={styles.smallBtn}>
                <Text>-15</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setStartTime((t) => adjustMinutes12h(t, 15))} style={styles.smallBtn}>
                <Text>+15</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setStartTime((t) => toggleAmPm(t))} style={styles.smallBtn}>
                <Text>AM/PM</Text>
              </TouchableOpacity>
            </View>

            {/* End time row */}
            <View style={styles.inputRow}>
              <Text style={styles.label}>End</Text>
              <TextInput
                placeholder="9:00 AM"
                value={endTime}
                onChangeText={(t) => setEndTime(normalizeTime12h(t))}
                onEndEditing={() => setEndTime((t) => normalizeTime12h(t))}
                style={styles.input}
              />
              <TouchableOpacity onPress={() => setEndTime((t) => adjustMinutes12h(t, -15))} style={styles.smallBtn}>
                <Text>-15</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setEndTime((t) => adjustMinutes12h(t, 15))} style={styles.smallBtn}>
                <Text>+15</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setEndTime((t) => toggleAmPm(t))} style={styles.smallBtn}>
                <Text>AM/PM</Text>
              </TouchableOpacity>
            </View>

            {/* Repeat toggle */}
            <View style={[styles.inputRow, { alignItems: "center" }]}>
              <TouchableOpacity
                onPress={() => {
                  if (isEditing && editingHasRecurrence) return; // cannot toggle if editing a recurring event
                  setRepeatOn(!repeatOn);
                }}
                style={styles.repeatToggle}
              >
                <Text style={{ color: repeatOn ? "#E05858" : "#031926" }}>
                  ↻ Repeat
                </Text>
              </TouchableOpacity>
              {repeatOn && (
                <Text style={{ marginLeft: 8 }}>
                  Every {repeatEveryWeeks} week • ends {repeatUntil}
                </Text>
              )}
            </View>

            {repeatOn && ( // show repeat interval and end date fields when repeat is on
              <>
                <View style={styles.inputRow}>
                  <Text style={styles.label}>Every (weeks)</Text>
                  <TextInput
                    placeholder="1"
                    keyboardType="number-pad"
                    value={repeatEveryWeeks}
                    onChangeText={setRepeatEveryWeeks}
                    style={styles.input}
                    editable={!isEditing || !editingHasRecurrence}
                  />
                </View>
                <View style={styles.inputRow}>
                  <Text style={styles.label}>Until (YYYY-MM-DD)</Text>
                  <TextInput
                    placeholder={draftDate}
                    value={repeatUntil}
                    onChangeText={setRepeatUntil}
                    style={styles.input}
                    editable={!isEditing || !editingHasRecurrence}
                  />
                </View>
                <Text style={styles.helperText}>
                  On {weekdayName(draftDate)} • Ends on {weekdayName(repeatUntil)}, {parseYmd(repeatUntil).toLocaleDateString()}
                </Text>
              </>
            )}

            <View style={[styles.inputRow, { marginTop: 6 }]}>
              <Text style={styles.label}>Add location</Text>
              <TextInput
                placeholder="Add a location"
                value={location}
                onChangeText={setLocation}
                style={styles.input}
              />
            </View>

            <View style={styles.inputRow}>
              <Text style={styles.label}>Add note</Text>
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

      {/* DELETE SCOPE MODAL */}
      <Modal visible={deleteScopeOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.scopeCard}>
            <Text style={styles.scopeTitle}>Delete recurring event</Text>
            <Text style={styles.scopeSub}>Which events do you want to delete?</Text>
            <View style={{ height: 10 }} />
            <TouchableOpacity
              style={[styles.scopeBtn, { backgroundColor: "#ffffff" }]}
              onPress={() => pendingDeleteEvent && deleteWithScope(pendingDeleteEvent, "ONE")}
            >
              <Text style={styles.scopeBtnText}>This only</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.scopeBtn, { backgroundColor: "#ffffff" }]}
              onPress={() => pendingDeleteEvent && deleteWithScope(pendingDeleteEvent, "THIS_AND_FUTURE")}
            >
              <Text style={styles.scopeBtnText}>This and following</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.scopeBtn, { backgroundColor: "#ffffff" }]}
              onPress={() => pendingDeleteEvent && deleteWithScope(pendingDeleteEvent, "ALL")}
            >
              <Text style={[styles.scopeBtnText, { color: "#d32f2f" }]}>All events</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.scopeBtn, { backgroundColor: "#f3f3f3" }]}
              onPress={() => {
                setDeleteScopeOpen(false);
                setPendingDeleteEvent(null);
              }}
            >
              <Text style={styles.scopeBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* EDIT SCOPE MODAL */}
      <Modal visible={editScopeOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.scopeCard}>
            <Text style={styles.scopeTitle}>Edit recurring event</Text>
            <Text style={styles.scopeSub}>Apply changes to:</Text>
            <View style={{ height: 10 }} />
            <TouchableOpacity
              style={[styles.scopeBtn, { backgroundColor: "#ffffff" }]}
              onPress={() => editWithScope("ONE")}
            >
              <Text style={styles.scopeBtnText}>This only</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.scopeBtn, { backgroundColor: "#ffffff" }]}
              onPress={() => editWithScope("THIS_AND_FUTURE")}
            >
              <Text style={styles.scopeBtnText}>This and following</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.scopeBtn, { backgroundColor: "#ffffff" }]}
              onPress={() => editWithScope("ALL")}
            >
              <Text style={[styles.scopeBtnText, { color: "#d32f2f" }]}>All events</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.scopeBtn, { backgroundColor: "#f3f3f3" }]}
              onPress={() => setEditScopeOpen(false)}
            >
              <Text style={styles.scopeBtnText}>Cancel</Text>
            </TouchableOpacity>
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
