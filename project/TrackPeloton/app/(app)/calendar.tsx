import React, { useState, useEffect} from "react";
import {StyleSheet, Text, View, Alert, FlatList} from "react-native";
import {Calendar as MyCalendar, DateObject} from "react-native-calendars";
import * as DeviceCalendar from "expo-calendar";


function isoDay(d: Date) {
  return d.toISOString().slice(0, 10);
} //YYYY-MM-DDTHH:mm:ss.sssZ -> YYYY-MM-DD

function firstDayOfMonth(yyyyMmDd: string) {
  const [y, m] = yyyyMmDd.split("-").map(Number);
  return new Date(y, m - 1, 1, 0, 0, 0, 0); //e.g., 2025-09-01 00:00:00.000 month is 0 based, so m-1
}
function lastDayOfMonth(yyyyMmDd: string) {
  const [y, m] = yyyyMmDd.split("-").map(Number);
  return new Date(y, m, 0, 23, 59, 59, 999);
}
function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0); //h, m, s, ms
  return x;
}
function endOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}
function combineDateAndTime(yyyyMmDd: string, hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const [y, mon, d] = yyyyMmDd.split("-").map(Number);
  return new Date(y, mon - 1, d, h ?? 0, m ?? 0, 0, 0);
}

const DOTS = [{color: "blue"}, {color: "green"}, {color: "orange"}];

export default function CalendarScreen() {
  const [calendarId, setCalendarId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(() => isoDay(new Date()));
  const [visibleMonth, setVisibleMonth] = useState<string>(() => isoDay(new Date()));
  const [marked, setMarked] = useState<Record<string, any>>({});
  const [eventsForDay, setEventsForDay] = useState<DeviceCalendar.Event[]>([]);


useEffect(() => {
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

      const writable = calendars.filter((c) => c.allowsModifications);


      const chosen = writable[0]?.id || calendars[0].id; //choose first writable calendar
      setCalendarId(chosen);

      await loadMonthDots(chosen, visibleMonth);
      await loadDayList(chosen, selectedDate);
    })();
  }, []);

  async function loadMonthDots(calId: string, yyyyMmDd: string) {
    const start = firstDayOfMonth(yyyyMmDd);
    const end = lastDayOfMonth(yyyyMmDd);
    const events = await DeviceCalendar.getEventsAsync([calId], start, end);

    //group by day
    const counts = new Map<string, number>();
    for (const ev of events) {
      if (!ev.startDate) continue;
      const day = isoDay(new Date(ev.startDate));
      counts.set(day, (counts.get(day) ?? 0) + 1);
    }

    //convert to marked dates format
    const m: Record<string, any> = {};
    counts.forEach((count, day) => {
      const dots = Array.from({ length: Math.min(count, DOTS.length) }, (_, i) => DOTS[i]);
      m[day] = { marked: true, dots };
    });

    m[selectedDate] = { ...(m[selectedDate] || {}), selected: true, selectedColor: "#1e90ff" };
    setMarked(m);
  }

  async function loadDayList(calId: string, yyyyMmDd: string) {
    const s = startOfDay(combineDateAndTime(yyyyMmDd, "00:00"));
    const e = endOfDay(combineDateAndTime(yyyyMmDd, "00:00"));
    const events = await DeviceCalendar.getEventsAsync([calId], s, e);
    events.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    setEventsForDay(events);
  }

  async function handleMonthChange(m: DateObject) {
    setVisibleMonth(m.dateString);
    if (calendarId) {
      await loadMonthDots(calendarId, m.dateString);
    }
  }

  async function handleDayPress(d: DateObject) {
    setSelectedDate(d.dateString);
    if (calendarId) {
      await loadDayList(calendarId, d.dateString);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Calendar</Text>

      <MyCalendar
        current={selectedDate}
        onDayPress={handleDayPress}
        onMonthChange={handleMonthChange}
        markedDates={marked}
        markingType="multi-dot"
        enableSwipeMonths
      />

      <Text style={[styles.heading, { marginTop: 16 }]}>{selectedDate}</Text>
      <FlatList
        data={eventsForDay}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text>No sessions</Text>}
        renderItem={({ item }) => (
          <View>
            <Text>{item.title || "Untitled"}</Text>
            <Text>
              {new Date(item.startDate).toLocaleTimeString()} - {new Date(item.endDate).toLocaleTimeString()}
            </Text>
          </View>
        )}
      />
    </View>
  );
}


const styles = StyleSheet.create({
  container: {flex: 1, padding: 20, marginTop: 50},
  heading: {fontSize: 18, fontWeight: "bold", marginBottom: 10},
});
