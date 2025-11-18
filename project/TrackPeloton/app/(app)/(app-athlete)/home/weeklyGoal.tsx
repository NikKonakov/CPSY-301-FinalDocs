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

import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";

// Goal Types
type GoalType = "distance" | "duration" | "sessions" | "custom";

interface WeeklyGoal {
  id: string;
  type: GoalType;
  title: string;
  target: number;
  current: number;
  unit: string;
  icon: string;
  color: string;
  completed: boolean;
}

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

  const formatDate = (date: Date) => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${months[date.getMonth()]} ${date.getDate()}`;
  };

  return `${formatDate(startOfWeek)} - ${formatDate(endOfWeek)}`;
};

/**
 * WeeklyGoalScreen Component
 */
export default function WeeklyGoalScreen() {
  const [goals, setGoals] = useState<WeeklyGoal[]>([
    {
      id: "1",
      type: "distance",
      title: "Running Distance",
      target: 25,
      current: 15,
      unit: "km",
      icon: "run",
      color: "#468189",
      completed: false,
    },
  ]);

  /**
   * Calculate weekly statistics
   */
  const getWeeklyStats = () => {
    const totalGoals = goals.length;
    const completedGoals = goals.filter((g) => g.completed).length;

    const averageProgress =
      totalGoals > 0
        ? Math.round(
            goals.reduce((sum, g) => sum + (g.current / g.target) * 100, 0) /
              totalGoals
          )
        : 0;

    const overallProgress =
      totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

    return { totalGoals, completedGoals, averageProgress, overallProgress };
  };

  const stats = getWeeklyStats();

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

      {/* Weekly Statistics Card */}
      <View style={styles.statsCard}>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Icon name="target" size={28} color="#468189" />
            <Text style={styles.statValue}>{stats.totalGoals}</Text>
            <Text style={styles.statLabel}>Total Goals</Text>
          </View>

          <View style={styles.statItem}>
            <Icon name="check-circle" size={28} color="#27AE60" />
            <Text style={styles.statValue}>{stats.completedGoals}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>

          <View style={styles.statItem}>
            <Icon name="chart-line" size={28} color="#E67E22" />
            <Text style={styles.statValue}>{stats.averageProgress}%</Text>
            <Text style={styles.statLabel}>Avg Progress</Text>
          </View>
        </View>

        {/* Overall Progress Bar */}
        <View style={styles.overallProgressContainer}>
          <View style={styles.overallProgressHeader}>
            <Text style={styles.overallProgressLabel}>Overall Completion</Text>
            <Text style={styles.overallProgressValue}>{stats.overallProgress}%</Text>
          </View>

          <View style={styles.overallProgressBar}>
            <View
              style={[
                styles.overallProgressFill,
                { width: `${stats.overallProgress}%` },
              ]}
            />
          </View>
        </View>
      </View>

      {/* Quick Add Presets */}
      <View style={styles.presetsCard}>
        <Text style={styles.presetsTitle}>Quick Add Goals</Text>

        <View style={styles.presetsRow}>
          <TouchableOpacity style={styles.presetButton}>
            <Icon name="run" size={24} color="#468189" />
            <Text style={styles.presetText}>Running</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.presetButton}>
            <Icon name="dumbbell" size={24} color="#E67E22" />
            <Text style={styles.presetText}>Workouts</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.presetButton}>
            <Icon name="clock-outline" size={24} color="#9B59B6" />
            <Text style={styles.presetText}>Duration</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F9FA",
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#000",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
  },
  addButton: {
    backgroundColor: "#468189",
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },

  statsCard: {
    backgroundColor: "#fff",
    margin: 16,
    padding: 20,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 20,
  },
  statItem: {
    alignItems: "center",
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#000",
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
  },
  overallProgressContainer: {
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
    paddingTop: 16,
  },
  overallProgressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  overallProgressLabel: {
    fontSize: 14,
    color: "#666",
  },
  overallProgressValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#468189",
  },
  overallProgressBar: {
    height: 12,
    backgroundColor: "#E0E0E0",
    borderRadius: 6,
    overflow: "hidden",
  },
  overallProgressFill: {
    height: "100%",
    backgroundColor: "#468189",
  },

  presetsCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 16,
  },
  presetsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 12,
  },
  presetsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  presetButton: {
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#F8F9FA",
    minWidth: 80,
  },
  presetText: {
    fontSize: 12,
    color: "#666",
    marginTop: 8,
  },
});