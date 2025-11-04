import React from "react";
import { View, Text, StyleSheet } from "react-native";

export default function SessionSummary({ visible, selectedAthlete }: {
  visible: boolean;
  selectedAthlete: string | null;
}) {
  if (!visible) return null;

  return (
    <View style={styles.summaryBox}>
      <Text style={styles.sectionTitle}>Session Summary</Text>
      <Text style={styles.sessionSubTitle}>Hill Climb Interval</Text>
      <Text style={styles.sessionDate}>Jan 3, 2025</Text>

      <Text style={styles.subTitle}>Performance</Text>
      <View style={styles.tableHeader}>
        <Text style={styles.th}>Name</Text>
        <Text style={styles.th}>Power</Text>
        <Text style={styles.th}>HR</Text>
        <Text style={styles.th}>Speed</Text>
      </View>
      <View style={styles.tableRow}><Text style={styles.td}>Alex Carter</Text><Text style={styles.td}>212 W</Text><Text style={styles.td}>150</Text><Text style={styles.td}>28.6</Text></View>
      <View style={[styles.tableRow, selectedAthlete === "John Doe" && styles.activeRow]}><Text style={styles.td}>John Doe</Text><Text style={styles.td}>207 W</Text><Text style={styles.td}>158</Text><Text style={styles.td}>26.1</Text></View>
      <View style={styles.tableRow}><Text style={styles.td}>Jordan Lee</Text><Text style={styles.td}>198 W</Text><Text style={styles.td}>153</Text><Text style={styles.td}>27.8</Text></View>
      <View style={styles.tableRow}><Text style={styles.td}>Liu Wei</Text><Text style={styles.td}>195 W</Text><Text style={styles.td}>151</Text><Text style={styles.td}>26.3</Text></View>
      <View style={styles.tableRow}><Text style={styles.td}>Rajiv Singh</Text><Text style={styles.td}>199 W</Text><Text style={styles.td}>152</Text><Text style={styles.td}>27.7</Text></View>
      <View style={styles.tableRow}><Text style={styles.td}>Sofia Kim</Text><Text style={styles.td}>209 W</Text><Text style={styles.td}>155</Text><Text style={styles.td}>27.9</Text></View>

      <Text style={styles.subTitle}>Summary</Text>
      <View style={styles.summaryTilesRow}>
        <View style={styles.tile}><Text style={styles.tileTitle}>Avg Power</Text><Text style={styles.tileValue}>207 W</Text></View>
        <View style={styles.tile}><Text style={styles.tileTitle}>Avg HR</Text><Text style={styles.tileValue}>151 bpm</Text></View>
        <View style={styles.tile}><Text style={styles.tileTitle}>Avg Speed</Text><Text style={styles.tileValue}>27.6 km/h</Text></View>
      </View>
      <View style={styles.summaryTilesRow}>
        <View style={styles.tile}><Text style={styles.tileTitle}>Avg Cadence</Text><Text style={styles.tileValue}>88 rpm</Text></View>
        <View style={styles.tile}><Text style={styles.tileTitle}>Avg Distance</Text><Text style={styles.tileValue}>42.1 km</Text></View>
        <View style={styles.tile}><Text style={styles.tileTitle}>Avg Duration</Text><Text style={styles.tileValue}>1h 32m</Text></View>
      </View>

      <Text style={styles.subTitle}>Distance: 5.90 km</Text>
      <Text>Moving Time: 29:50</Text>
      <Text>Elapsed Time: 30:30</Text>
      <Text>Paused Time: 00:40</Text>
      <Text>Start Time: 01:54 PM</Text>
      <Text>End Time: 02:25 PM</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  summaryBox: {
    marginTop: 24,
    padding: 16,
    backgroundColor: "#fff",
    borderRadius: 8,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 4,
  },
  sessionSubTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  sessionDate: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
  },
  subTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 8,
  },
  tableHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderColor: "#ccc",
  },
  tableRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  th: { flex: 1, fontWeight: "bold" },
  td: { flex: 1 },
  activeRow: {
    backgroundColor: "#e0f0f8",
  },
  summaryTilesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  tile: {
    flex: 1,
    marginHorizontal: 4,
    padding: 8,
    backgroundColor: "#f3f4f6",
    borderRadius: 8,
    alignItems: "center",
  },
  tileTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: "#666",
  },
  tileValue: {
    fontSize: 14,
    fontWeight: "bold",
  },
});
