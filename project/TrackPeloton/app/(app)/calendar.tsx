import React, { useState } from "react";
import {StyleSheet, Text, View} from "react-native";
import {Calendar as MyCalendar, DateObject} from "react-native-calendars";

export default function CalendarScreen() {
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = new Date().toISOString().slice(0, 10); //YYYY-MM-DDTHH:mm:ss.sssZ -> YYYY-MM-DD
    return today;
  });

  const onDayPress = (d: DateObject) => setSelectedDate(d.dateString);

  return (
    <View style={styles.container}>
      <MyCalendar
        current={selectedDate}
        onDayPress={onDayPress}
        markedDates={{ [selectedDate]: { selected: true } }}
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
