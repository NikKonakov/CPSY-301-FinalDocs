/**
 * @fileoverview Weekly Goal Screen - Goal setting for athletes
 *
 * Purpose: Allow athletes to set weekly training goals
 *
 * TODO: Implement weekly goal setting UI
 * TODO: Add Firestore integration to save goals
 * TODO: Display goal progress tracking
 * TODO: Add notifications for goal reminders
 *
 * Potential Features:
 * - Set weekly distance/duration targets
 * - Track completion progress
 * - Compare actual vs target performance
 * - Historical goal achievement view
 *
 * Navigation: Accessible from athlete home screen
 */

/**
 * @fileoverview Weekly Goal Screen - Base layout
 *
 * Purpose: Initial structure for the Weekly Goal screen UI.
 * Includes static layout & header only.
 */

import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";

/**
 * Get current week date range
 */
const getCurrentWeekRange = () => {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - dayOfWeek);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);

  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const format = (d: Date) => `${months[d.getMonth()]} ${d.getDate()}`;

  return `${format(startOfWeek)} - ${format(endOfWeek)}`;
};

/**
 * WeeklyGoalScreen Component (Stage 1)
 */
export default function WeeklyGoalScreen() {
  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Weekly Goals</Text>
          <Text style={styles.headerSubtitle}>{getCurrentWeekRange()}</Text>
        </View>

        <TouchableOpacity style={styles.addButton}>
          <Icon name="plus" size={24} color="#fff" />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FA" },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  headerTitle: { fontSize: 28, fontWeight: "bold", color: "#000" },
  headerSubtitle: { fontSize: 14, color: "#666", marginTop: 4 },

  addButton: {
    backgroundColor: "#468189",
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
});

