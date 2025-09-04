import React, { useState } from "react";
import {StyleSheet, Text, View} from "react-native";
import {Calendar as MyCalendar, DateObject} from "react-native-calendars";

type Session = { id: string; date: string; title: string };

export default function CalendarScreen() {
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = new Date().toISOString().slice(0, 10); //YYYY-MM-DDTHH:mm:ss.sssZ -> YYYY-MM-DD
    return today;
  });

  const [sessions] = useState<Session[]>([
    { id: "1", date: "2025-09-01", title: "Ride 1" },
    { id: "2", date: "2025-09-02", title: "Ride 2" },
    { id: "3", date: "2025-09-03", title: "Ride 3" },
  ]);

  const marked = React.useMemo(() => {
    const dotsByDay: Record<string, { dots: {color: string}[] }> = {};
    for (const s of sessions) {
      const arr = dotsByDay[s.date]?.dots ?? [];
      arr.push({ color: "blue" });
      dotsByDay[s.date] = { dots: arr.slice(0, 3) }; // Limit to 3 dots per day
    }
    return {
      ...dotsByDay,
      [selectedDate]: { ...(dotsByDay[selectedDate] || {}), selected: true, selectedColor: "orange" },
    };
  }, [sessions, selectedDate]);

  const onDayPress = (d: DateObject) => setSelectedDate(d.dateString);

  return (
    <View style={styles.container}>
      <MyCalendar
        current={selectedDate}
        onDayPress={onDayPress}
        markedDates={{ [selectedDate]: { selected: true, selectedColor: "orange" } }}
        markingType={"multi-dot"}
        markedDates={marked}
        enableSwipeMonths
      />
      <Text style={styles.selected_date}>Selected: {selectedDate}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, padding: 20, marginTop: 70},
  selected_date: {marginTop: 20},
});
