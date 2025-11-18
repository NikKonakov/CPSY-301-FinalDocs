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
  TextInput,
  Modal,
  Alert,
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
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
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
    {
      id: "2",
      type: "sessions",
      title: "Workout Sessions",
      target: 5,
      current: 3,
      unit: "sessions",
      icon: "dumbbell",
      color: "#E67E22",
      completed: false,
    },
    {
      id: "3",
      type: "duration",
      title: "Training Time",
      target: 10,
      current: 6,
      unit: "hours",
      icon: "clock-outline",
      color: "#9B59B6",
      completed: false,
    },
  ]);

  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editingGoal, setEditingGoal] = useState<WeeklyGoal | null>(null);
  const [newGoal, setNewGoal] = useState({
    title: "",
    target: "",
    unit: "",
    type: "custom" as GoalType,
  });

  /**
   * Calculate weekly statistics
   */
  const getWeeklyStats = () => {
    const totalGoals = goals.length;
    const completedGoals = goals.filter((g) => g.completed).length;
    const overallProgress = totalGoals > 0 
      ? Math.round((completedGoals / totalGoals) * 100) 
      : 0;
    const averageProgress = totalGoals > 0
      ? Math.round(
          goals.reduce((sum, g) => sum + (g.current / g.target) * 100, 0) / totalGoals
        )
      : 0;

    return { totalGoals, completedGoals, overallProgress, averageProgress };
  };

  /**
   * Update goal progress
   */
  const updateProgress = (id: string, value: number) => {
    setGoals(
      goals.map((goal) => {
        if (goal.id === id) {
          const newCurrent = Math.max(0, Math.min(value, goal.target * 1.5)); // Allow 150% over-achievement
          return {
            ...goal,
            current: newCurrent,
            completed: newCurrent >= goal.target,
          };
        }
        return goal;
      })
    );
  };

  /**
   * Toggle goal completion
   */
  const toggleCompletion = (id: string) => {
    setGoals(
      goals.map((goal) =>
        goal.id === id
          ? {
              ...goal,
              completed: !goal.completed,
              current: !goal.completed ? goal.target : goal.current,
            }
          : goal
      )
    );
  };

  /**
   * Add new goal
   */
  const addGoal = () => {
    if (!newGoal.title || !newGoal.target || !newGoal.unit) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    const goalColors = ["#468189", "#E67E22", "#9B59B6", "#3498DB", "#E74C3C"];
    const goalIcons = ["target", "trophy", "star", "flag-checkered", "bullseye"];

    const goal: WeeklyGoal = {
      id: Date.now().toString(),
      type: newGoal.type,
      title: newGoal.title,
      target: parseFloat(newGoal.target),
      current: 0,
      unit: newGoal.unit,
      icon: goalIcons[goals.length % goalIcons.length],
      color: goalColors[goals.length % goalColors.length],
      completed: false,
    };

    setGoals([...goals, goal]);
    setNewGoal({ title: "", target: "", unit: "", type: "custom" });
    setIsAddModalVisible(false);
  };

  /**
   * Open edit modal
   */
  const openEditModal = (goal: WeeklyGoal) => {
    setEditingGoal(goal);
    setIsEditModalVisible(true);
  };

  /**
   * Update existing goal
   */
  const updateGoal = () => {
    if (!editingGoal) return;

    setGoals(
      goals.map((g) =>
        g.id === editingGoal.id
          ? { ...g, title: editingGoal.title, target: editingGoal.target }
          : g
      )
    );
    setIsEditModalVisible(false);
    setEditingGoal(null);
  };

  /**
   * Delete goal
   */
  const deleteGoal = (id: string) => {
    Alert.alert("Delete Goal", "Are you sure you want to delete this goal?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => setGoals(goals.filter((g) => g.id !== id)),
      },
    ]);
  };

  /**
   * Quick add preset goals
   */
  const addPresetGoal = (preset: { title: string; target: number; unit: string; type: GoalType; icon: string; color: string }) => {
    const goal: WeeklyGoal = {
      id: Date.now().toString(),
      ...preset,
      current: 0,
      completed: false,
    };
    setGoals([...goals, goal]);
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
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setIsAddModalVisible(true)}
        >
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
      {goals.length < 3 && (
        <View style={styles.presetsCard}>
          <Text style={styles.presetsTitle}>Quick Add Goals</Text>
          <View style={styles.presetsRow}>
            <TouchableOpacity
              style={styles.presetButton}
              onPress={() =>
                addPresetGoal({
                  title: "Running Distance",
                  target: 20,
                  unit: "km",
                  type: "distance",
                  icon: "run",
                  color: "#468189",
                })
              }
            >
              <Icon name="run" size={24} color="#468189" />
              <Text style={styles.presetText}>Running</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.presetButton}
              onPress={() =>
                addPresetGoal({
                  title: "Workout Sessions",
                  target: 5,
                  unit: "sessions",
                  type: "sessions",
                  icon: "dumbbell",
                  color: "#E67E22",
                })
              }
            >
              <Icon name="dumbbell" size={24} color="#E67E22" />
              <Text style={styles.presetText}>Workouts</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.presetButton}
              onPress={() =>
                addPresetGoal({
                  title: "Training Time",
                  target: 10,
                  unit: "hours",
                  type: "duration",
                  icon: "clock-outline",
                  color: "#9B59B6",
                })
              }
            >
              <Icon name="clock-outline" size={24} color="#9B59B6" />
              <Text style={styles.presetText}>Duration</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Goals List */}
      {goals.length === 0 ? (
        <View style={styles.emptyState}>
          <Icon name="target" size={80} color="#ccc" />
          <Text style={styles.emptyTitle}>No goals set yet</Text>
          <Text style={styles.emptySubtitle}>
            Set your first weekly goal to start tracking your progress
          </Text>
        </View>
      ) : (
        goals.map((goal) => {
          const progress = Math.min((goal.current / goal.target) * 100, 100);
          const isOverAchieved = goal.current > goal.target;

          return (
            <View key={goal.id} style={styles.goalCard}>
              {/* Goal Header */}
              <View style={styles.goalHeader}>
                <View style={[styles.goalIcon, { backgroundColor: goal.color + "20" }]}>
                  <Icon name={goal.icon as any} size={24} color={goal.color} />
                </View>
                <View style={styles.goalInfo}>
                  <Text style={styles.goalTitle}>{goal.title}</Text>
                  <Text style={styles.goalSubtitle}>
                    Target: {goal.target} {goal.unit}
                  </Text>
                </View>
                <View style={styles.goalActions}>
                  <TouchableOpacity
                    onPress={() => openEditModal(goal)}
                    style={styles.iconButton}
                  >
                    <Icon name="pencil" size={18} color="#666" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => deleteGoal(goal.id)}
                    style={styles.iconButton}
                  >
                    <Icon name="trash-can-outline" size={18} color="#E74C3C" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Progress Section */}
              <View style={styles.progressSection}>
                <View style={styles.progressHeader}>
                  <Text style={styles.progressLabel}>
                    {goal.current} / {goal.target} {goal.unit}
                  </Text>
                  <Text
                    style={[
                      styles.progressPercentage,
                      { color: goal.completed ? "#27AE60" : goal.color },
                    ]}
                  >
                    {Math.round(progress)}%
                  </Text>
                </View>
                <View style={styles.progressBarContainer}>
                  <View
                    style={[
                      styles.progressBar,
                      {
                        width: `${progress}%`,
                        backgroundColor: goal.completed ? "#27AE60" : goal.color,
                      },
                    ]}
                  />
                </View>
                {isOverAchieved && (
                  <Text style={styles.overAchievedText}>
                    🎉 Over-achieved by {Math.round(goal.current - goal.target)} {goal.unit}!
                  </Text>
                )}
              </View>

              {/* Progress Controls */}
              <View style={styles.controlsSection}>
                <TouchableOpacity
                  style={styles.controlButton}
                  onPress={() => updateProgress(goal.id, goal.current - 1)}
                >
                  <Icon name="minus" size={20} color={goal.color} />
                </TouchableOpacity>
                <TextInput
                  style={styles.progressInput}
                  value={goal.current.toString()}
                  onChangeText={(text) => {
                    const value = parseFloat(text) || 0;
                    updateProgress(goal.id, value);
                  }}
                  keyboardType="numeric"
                />
                <TouchableOpacity
                  style={styles.controlButton}
                  onPress={() => updateProgress(goal.id, goal.current + 1)}
                >
                  <Icon name="plus" size={20} color={goal.color} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.completeButton,
                    goal.completed && styles.completeButtonActive,
                  ]}
                  onPress={() => toggleCompletion(goal.id)}
                >
                  <Icon
                    name={goal.completed ? "check-circle" : "checkbox-blank-circle-outline"}
                    size={24}
                    color={goal.completed ? "#27AE60" : "#ccc"}
                  />
                  <Text
                    style={[
                      styles.completeButtonText,
                      goal.completed && styles.completeButtonTextActive,
                    ]}
                  >
                    {goal.completed ? "Completed" : "Mark Complete"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })
      )}

      {/* Add Goal Modal */}
      <Modal
        visible={isAddModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsAddModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Goal</Text>
              <TouchableOpacity
                onPress={() => setIsAddModalVisible(false)}
                style={styles.closeButton}
              >
                <Icon name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Goal Title (e.g., Running Distance)"
              value={newGoal.title}
              onChangeText={(text) => setNewGoal({ ...newGoal, title: text })}
              placeholderTextColor="#888"
            />

            <TextInput
              style={styles.input}
              placeholder="Target Value (e.g., 25)"
              value={newGoal.target}
              onChangeText={(text) => setNewGoal({ ...newGoal, target: text })}
              keyboardType="numeric"
              placeholderTextColor="#888"
            />

            <TextInput
              style={styles.input}
              placeholder="Unit (e.g., km, hours, sessions)"
              value={newGoal.unit}
              onChangeText={(text) => setNewGoal({ ...newGoal, unit: text })}
              placeholderTextColor="#888"
            />

            <TouchableOpacity style={styles.submitButton} onPress={addGoal}>
              <Text style={styles.submitButtonText}>Add Goal</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Edit Goal Modal */}
      <Modal
        visible={isEditModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Goal</Text>
              <TouchableOpacity
                onPress={() => setIsEditModalVisible(false)}
                style={styles.closeButton}
              >
                <Icon name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            {editingGoal && (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Goal Title"
                  value={editingGoal.title}
                  onChangeText={(text) =>
                    setEditingGoal({ ...editingGoal, title: text })
                  }
                  placeholderTextColor="#888"
                />

                <TextInput
                  style={styles.input}
                  placeholder="Target Value"
                  value={editingGoal.target.toString()}
                  onChangeText={(text) =>
                    setEditingGoal({
                      ...editingGoal,
                      target: parseFloat(text) || 0,
                    })
                  }
                  keyboardType="numeric"
                  placeholderTextColor="#888"
                />

                <TouchableOpacity
                  style={styles.submitButton}
                  onPress={updateGoal}
                >
                  <Text style={styles.submitButtonText}>Update Goal</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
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
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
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
    alignItems: "center",
    marginBottom: 8,
  },
  overallProgressLabel: {
    fontSize: 14,
    color: "#666",
    fontWeight: "600",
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
    borderRadius: 6,
  },
  presetsCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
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
  goalCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  goalHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  goalIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  goalInfo: {
    flex: 1,
  },
  goalTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  goalSubtitle: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
  },
  goalActions: {
    flexDirection: "row",
    gap: 8,
  },
  iconButton: {
    padding: 8,
  },
  progressSection: {
    marginBottom: 16,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 14,
    color: "#666",
  },
  progressPercentage: {
    fontSize: 18,
    fontWeight: "bold",
  },
  progressBarContainer: {
    height: 10,
    backgroundColor: "#E0E0E0",
    borderRadius: 5,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    borderRadius: 5,
  },
  overAchievedText: {
    fontSize: 12,
    color: "#27AE60",
    marginTop: 4,
    fontWeight: "600",
  },
  controlsSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  controlButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F1F3F4",
    justifyContent: "center",
    alignItems: "center",
  },
  progressInput: {
    width: 70,
    height: 40,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    textAlign: "center",
    fontSize: 16,
    color: "#000",
  },
  completeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F3F4",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  completeButtonActive: {
    backgroundColor: "#27AE6020",
  },
  completeButtonText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "600",
  },
  completeButtonTextActive: {
    color: "#27AE60",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#999",
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#ccc",
    marginTop: 8,
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    width: "90%",
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#000",
  },
  closeButton: {
    padding: 4,
  },
  input: {
    backgroundColor: "#F1F3F4",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
    color: "#000",
  },
  submitButton: {
    backgroundColor: "#468189",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
  },
  submitButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});