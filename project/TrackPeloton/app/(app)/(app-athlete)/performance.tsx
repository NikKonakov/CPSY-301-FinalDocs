/**
 * @fileoverview Athlete Performance Screen - Historical session data viewer
 *
 * Features:
 * - Session performance metrics display
 * - Route map visualization
 * - Power, heart rate, speed, distance stats
 * - Elapsed/paused time tracking
 *
 * Current State: USES MOCK DATA
 * - Mock route: NOSE_CREEK_LOOP
 * - Static map image from assets
 * - Hardcoded performance values
 *
 * TODO: Replace mock data with Firestore integration
 * TODO: Query actual session data by sessionId parameter
 * TODO: Integrate Google Maps for dynamic route display
 * TODO: Add charts for power/HR trends over time
 * TODO: Add loading states while fetching data
 * TODO: Handle error states (session not found)
 * TODO: Add session comparison feature
 * TODO: Export session data as GPX/TCX
 *
 * Navigation: Accessed from home screen "Start Tracking" button
 */

import { NOSE_CREEK_LOOP } from "@/mock/route_loops";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import React from "react";
import {
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

/**
 * Performance - Athlete performance data viewer
 *
 * Displays post-session performance metrics and route map
 * Currently uses mock data - needs Firestore integration
 *
 * @returns {JSX.Element} Performance dashboard
 */
export default function Performance() {
  /** Formatted current date for display */
  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // TODO: Get sessionId from route parameters
  // TODO: Fetch session data from Firestore
  // TODO: Display actual session date instead of current date

  /**
   * Mock route data - calculate midpoint for map centering
   * TODO: Use this when integrating Google Maps with actual route data
   */
  const midIndex = Math.floor((NOSE_CREEK_LOOP.length / 5) * 3.5);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const midPoint = NOSE_CREEK_LOOP[midIndex];

  /**
   * Render: Performance metrics dashboard
   *
   * Layout:
   * - Title and date
   * - Route map (mock image)
   * - Stats grid:
   *   - Avg Power & Distance (tall card)
   *   - Elapsed/Paused Time (tall card)
   *   - Start/End Time (tall card)
   *   - Avg Heart Rate (standard)
   *   - Avg Speed (standard)
   *   - Avg Cadence (standard)
   */
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <Text style={styles.title}>My Performance</Text>
      <Text style={styles.date}>{currentDate}</Text>

      {/* Mock Map Image - TODO: Replace with Google Maps component */}
      <View style={styles.imageBox}>
        <Image
          source={require("@/assets/fakemap/map.png")}
          style={styles.image}
          resizeMode="cover"
        />
      </View>

      {/* Performance Stats Grid - All values are mock data */}
      <View style={styles.statsGrid}>
        {/* Tall Card: Power & Distance */}
        <View style={styles.statItemTall}>
          <View style={styles.row}>
            <Icon
              name="lightning-bolt"
              size={22}
              color="#ff9800"
              style={styles.icon}
            />
            <View>
              <Text style={styles.statLabel}>Avg Power</Text>
              <Text style={styles.statValue}>189 w</Text>{" "}
              {/* TODO: From Firestore */}
            </View>
          </View>
          <View style={[styles.row, { marginTop: 10 }]}>
            <Icon
              name="map-marker-distance"
              size={22}
              color="#2196f3"
              style={styles.icon}
            />
            <View>
              <Text style={styles.statLabel}>Distance</Text>
              <Text style={styles.statValue}>6 km</Text>{" "}
              {/* TODO: From Firestore */}
            </View>
          </View>
        </View>

        {/* Tall Card: Elapsed/Paused Time */}
        <View style={styles.statItemTall}>
          <Text style={styles.statLabel}>Elapsed Time</Text>
          <Text style={styles.statValue}>1h 24m</Text>{" "}
          {/* TODO: From Firestore */}
          <Text style={[styles.statLabel, { marginTop: 6 }]}>Paused Time</Text>
          <Text style={styles.statValue}>10m</Text> {/* TODO: From Firestore */}
        </View>

        {/* Tall Card: Start/End Time */}
        <View style={styles.statItemTall}>
          <Text style={styles.statLabel}>Starting Time</Text>
          <Text style={styles.statValue}>08:05 AM</Text>{" "}
          {/* TODO: From Firestore */}
          <Text style={[styles.statLabel, { marginTop: 6 }]}>Ending Time</Text>
          <Text style={styles.statValue}>09:19 AM</Text>{" "}
          {/* TODO: From Firestore */}
        </View>

        {/* Standard Card: Heart Rate */}
        <View style={styles.statItem}>
          <Icon
            name="heart-pulse"
            size={22}
            color="#e53935"
            style={styles.icon}
          />
          <Text style={styles.statLabel}>Avg Heart Rate</Text>
          <Text style={styles.statValue}>138 bpm</Text>{" "}
          {/* TODO: From Firestore */}
        </View>

        {/* Standard Card: Speed */}
        <View style={styles.statItem}>
          <Icon
            name="speedometer"
            size={22}
            color="#4caf50"
            style={styles.icon}
          />
          <Text style={styles.statLabel}>Avg Speed</Text>
          <Text style={styles.statValue}>14 km/h</Text>{" "}
          {/* TODO: From Firestore */}
        </View>

        <View style={styles.statItem}>
          <Icon name="repeat" size={22} color="#9c27b0" style={styles.icon} />
          <Text style={styles.statLabel}>Avg Cadence</Text>
          <Text style={styles.statValue}>85 rpm</Text>
        </View>
      </View>

      <View style={styles.feedbackBox}>
        <Text style={styles.feedbackTitle}>📝 Coach’s feedback</Text>
        <Text style={styles.feedbackText}>
          Strong ride today! Keep cadence steady on climbs.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 16, marginTop: 40 },
  title: { fontSize: 22, fontWeight: "bold", marginBottom: 4 },
  date: { fontSize: 14, color: "#777", marginBottom: 16 },
  imageBox: {
    width: Dimensions.get("window").width - 32,
    height: Dimensions.get("window").height * 0.35,
    marginBottom: 16,
    borderRadius: 12,
    overflow: "hidden",
    alignSelf: "center",
    backgroundColor: "#f0f0f0", // placeholder background
    justifyContent: "center",
    alignItems: "center",
  },
  image: { width: "100%", height: "100%" },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  statItem: {
    width: "48%",
    backgroundColor: "#f8f8f8",
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    alignItems: "flex-start",
  },
  statItemTall: {
    width: "48%",
    backgroundColor: "#f8f8f8",
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    minHeight: 100,
    justifyContent: "center",
  },
  statLabel: { fontSize: 13, color: "#555" },
  statValue: { fontSize: 16, fontWeight: "bold", marginTop: 4 },
  feedbackBox: {
    backgroundColor: "#fff4f4",
    borderLeftWidth: 4,
    borderLeftColor: "#d9534f",
    padding: 12,
    borderRadius: 6,
    marginBottom: 32,
  },
  feedbackTitle: { fontWeight: "bold", marginBottom: 4 },
  feedbackText: { color: "#333" },
  row: { flexDirection: "row", alignItems: "center" },
  icon: { marginRight: 8 },
});
