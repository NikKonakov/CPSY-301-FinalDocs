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
import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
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

const COLORS = {
  primary: "#468189",
  orange: "#E67E22",
  purple: "#9B59B6",
  blue: "#3498DB",
  green: "#27AE60",
  red: "#E74C3C",
  grayBorder: "#E0E0E0",
  grayBackground: "#F8F9FA",
  grayLight: "#F1F3F4",
  grayMedium: "#ccc",
  grayText: "#666",
  grayTextLight: "#999",
  grayTextLighter: "#ccc",
  inputBg: "#F1F3F4",
};

// Preset goals extracted to avoid recreating array on each render
const PRESET_GOALS: {
  title: string;
  target: number;
  unit: string;
  type: GoalType;
  icon: string;
  color: string;
  label: string;
}[] = [
  {
    title: "Running Distance",
    target: 20,
    unit: "km",
    type: "distance",
    icon: "run",
    color: COLORS.primary,
    label: "Running",
  },
  {
    title: "Workout Sessions",
    target: 5,
    unit: "sessions",
    type: "sessions",
    icon: "dumbbell",
    color: COLORS.orange,
    label: "Workouts",
  },
  {
    title: "Training Time",
    target: 10,
    unit: "hours",
    type: "duration",
    icon: "clock-outline",
    color: COLORS.purple,
    label: "Duration",
  },
];

// Get current week date range
const getCurrentWeekRange = () => {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - dayOfWeek);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);

  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const formatDate = (date: Date) =>
    `${months[date.getMonth()]} ${date.getDate()}`;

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
      color: COLORS.primary,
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
      color: COLORS.orange,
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
      color: COLORS.purple,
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
   * Memoized so it only recalculates when `goals` change
   */
  const stats = useMemo(() => {
    const totalGoals = goals.length;
    const completedGoals = goals.filter((g) => g.completed).length;
    const overallProgress =
      totalGoals > 0
        ? Math.round((completedGoals / totalGoals) * 100)
        : 0;
    const averageProgress =
      totalGoals > 0
        ? Math.round(
            goals.reduce(
              (sum, g) => sum + (g.current / g.target) * 100,
              0
            ) / totalGoals
          )
        : 0;

    return { totalGoals, completedGoals, overallProgress, averageProgress };
  }, [goals]);

  /**
   * Update goal progress
   */
  const updateProgress = useCallback((id: string, value: number) => {
    setGoals((prevGoals) =>
      prevGoals.map((goal) => {
        if (goal.id === id) {
          const newCurrent = Math.max(
            0,
            Math.min(value, goal.target * 1.5)
          ); // Allow 150% over-achievement
          return {
            ...goal,
            current: newCurrent,
            completed: newCurrent >= goal.target,
          };
        }
        return goal;
      })
    );
  }, []);

  /**
   * Toggle goal completion
   */
  const toggleCompletion = useCallback((id: string) => {
    setGoals((prevGoals) =>
      prevGoals.map((goal) =>
        goal.id === id
          ? {
              ...goal,
              completed: !goal.completed,
              current: !goal.completed ? goal.target : goal.current,
            }
          : goal
      )
    );
  }, []);

  /**
   * Add new goal
   */
  const addGoal = useCallback(() => {
    if (!newGoal.title || !newGoal.target || !newGoal.unit) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    const goalColors = [
      COLORS.primary,
      COLORS.orange,
      COLORS.purple,
      COLORS.blue,
      COLORS.red,
    ];
    const goalIcons = [
      "target",
      "trophy",
      "star",
      "flag-checkered",
      "bullseye",
    ];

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

    setGoals((prev) => [...prev, goal]);
    setNewGoal({ title: "", target: "", unit: "", type: "custom" });
    setIsAddModalVisible(false);
  }, [goals.length, newGoal]);

  /**
   * Open edit modal
   */
  const openEditModal = useCallback((goal: WeeklyGoal) => {
    setEditingGoal(goal);
    setIsEditModalVisible(true);
  }, []);

  /**
   * Update existing goal
   */
  const updateGoal = useCallback(() => {
    if (!editingGoal) return;

    setGoals((prevGoals) =>
      prevGoals.map((g) =>
        g.id === editingGoal.id
          ? {
              ...g,
              title: editingGoal.title,
              target: editingGoal.target,
            }
          : g
      )
    );
    setIsEditModalVisible(false);
    setEditingGoal(null);
  }, [editingGoal]);

  /**
   * Delete goal
   */
  const deleteGoal = useCallback((id: string) => {
    Alert.alert("Delete Goal", "Are you sure you want to delete this goal?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () =>
          setGoals((prevGoals) => prevGoals.filter((g) => g.id !== id)),
      },
    ]);
  }, []);

  /**
   * Quick add preset goals
   */
  const addPresetGoal = useCallback((preset: {
    title: string;
    target: number;
    unit: string;
    type: GoalType;
    icon: string;
    color: string;
    label?: string;
  }) => {
    const goal: WeeklyGoal = {
      id: Date.now().toString(),
      title: preset.title,
      target: preset.target,
      unit: preset.unit,
      type: preset.type,
      icon: preset.icon,
      color: preset.color,
      current: 0,
      completed: false,
    };
    setGoals((prev) => [...prev, goal]);
  }, []);

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: COLORS.grayBackground }}
    >
      {/* Header */}
      <View
        className="flex-row justify-between items-center px-5 py-4 bg-white border-b"
        style={{ borderColor: COLORS.grayBorder }}
      >
        <View>
          <Text className="text-2xl font-bold text-black">Weekly Goals</Text>
          <Text
            className="text-xs mt-1"
            style={{ color: COLORS.grayText }}
          >
            {getCurrentWeekRange()}
          </Text>
        </View>
        <TouchableOpacity
          className="w-12 h-12 rounded-full justify-center items-center shadow"
          style={{ backgroundColor: COLORS.primary }}
          onPress={() => setIsAddModalVisible(true)}
        >
          <Icon name="plus" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Weekly Statistics Card */}
      <View className="mx-4 my-4 p-5 rounded-2xl shadow-sm bg-white">
        <View className="flex-row justify-around mb-5">
          <View className="items-center">
            <Icon name="target" size={28} color={COLORS.primary} />
            <Text className="text-xl font-bold text-black mt-2">
              {stats.totalGoals}
            </Text>
            <Text
              className="text-xs mt-1"
              style={{ color: COLORS.grayText }}
            >
              Total Goals
            </Text>
          </View>
          <View className="items-center">
            <Icon name="check-circle" size={28} color={COLORS.green} />
            <Text className="text-xl font-bold text-black mt-2">
              {stats.completedGoals}
            </Text>
            <Text
              className="text-xs mt-1"
              style={{ color: COLORS.grayText }}
            >
              Completed
            </Text>
          </View>
          <View className="items-center">
            <Icon name="chart-line" size={28} color={COLORS.orange} />
            <Text className="text-xl font-bold text-black mt-2">
              {stats.averageProgress}%
            </Text>
            <Text
              className="text-xs mt-1"
              style={{ color: COLORS.grayText }}
            >
              Avg Progress
            </Text>
          </View>
        </View>

        {/* Overall Progress Bar */}
        <View
          className="pt-4 border-t"
          style={{ borderColor: COLORS.grayBorder }}
        >
          <View className="flex-row justify-between items-center mb-2">
            <Text
              className="text-sm font-semibold"
              style={{ color: COLORS.grayText }}
            >
              Overall Completion
            </Text>
            <Text
              className="text-lg font-bold"
              style={{ color: COLORS.primary }}
            >
              {stats.overallProgress}%
            </Text>
          </View>
          <View
            className="h-3 rounded-full overflow-hidden"
            style={{ backgroundColor: COLORS.grayBorder }}
          >
            <View
              className="h-full rounded-full"
              style={{
                width: `${stats.overallProgress}%`,
                backgroundColor: COLORS.primary,
              }}
            />
          </View>
        </View>
      </View>

      {/* Quick Add Presets */}
      {goals.length < 3 && (
        <View className="mx-4 mb-4 p-4 rounded-2xl shadow-sm bg-white">
          <Text className="text-base font-semibold text-black mb-3">
            Quick Add Goals
          </Text>
          <View className="flex-row justify-around">
            {PRESET_GOALS.map((preset) => (
              <TouchableOpacity
                key={preset.title}
                className="items-center p-3 rounded-xl min-w-[80px]"
                style={{ backgroundColor: COLORS.grayBackground }}
                onPress={() => addPresetGoal(preset)}
              >
                <Icon
                  name={preset.icon as any}
                  size={24}
                  color={preset.color}
                />
                <Text
                  className="text-xs mt-2"
                  style={{ color: COLORS.grayText }}
                >
                  {preset.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Goals List */}
      {goals.length === 0 ? (
        <View className="items-center px-10 py-16">
          <Icon name="target" size={80} color={COLORS.grayMedium} />
          <Text
            className="text-lg font-semibold mt-4"
            style={{ color: COLORS.grayTextLight }}
          >
            No goals set yet
          </Text>
          <Text
            className="text-sm text-center mt-2"
            style={{ color: COLORS.grayTextLighter }}
          >
            Set your first weekly goal to start tracking your progress
          </Text>
        </View>
      ) : (
        goals.map((goal) => {
          const progress = Math.min(
            (goal.current / goal.target) * 100,
            100
          );
          const isOverAchieved = goal.current > goal.target;

          return (
            <View
              key={goal.id}
              className="mx-4 mb-4 p-4 rounded-2xl shadow-sm bg-white"
            >
              {/* Goal Header */}
              <View className="flex-row items-center mb-4">
                <View
                  className="w-12 h-12 rounded-full justify-center items-center mr-3"
                  style={{ backgroundColor: goal.color + "20" }}
                >
                  <Icon
                    name={goal.icon as any}
                    size={24}
                    color={goal.color}
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-semibold text-black">
                    {goal.title}
                  </Text>
                  <Text
                    className="text-xs mt-1"
                    style={{ color: COLORS.grayText }}
                  >
                    Target: {goal.target} {goal.unit}
                  </Text>
                </View>
                <View className="flex-row space-x-1">
                  <TouchableOpacity
                    onPress={() => openEditModal(goal)}
                    className="p-2"
                  >
                    <Icon name="pencil" size={18} color={COLORS.grayText} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => deleteGoal(goal.id)}
                    className="p-2"
                  >
                    <Icon
                      name="trash-can-outline"
                      size={18}
                      color={COLORS.red}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Progress Section */}
              <View className="mb-4">
                <View className="flex-row justify-between items-center mb-2">
                  <Text
                    className="text-sm"
                    style={{ color: COLORS.grayText }}
                  >
                    {goal.current} / {goal.target} {goal.unit}
                  </Text>
                  <Text
                    className="text-lg font-bold"
                    style={{
                      color: goal.completed ? COLORS.green : goal.color,
                    }}
                  >
                    {Math.round(progress)}%
                  </Text>
                </View>
                <View
                  className="h-2.5 rounded-full overflow-hidden"
                  style={{ backgroundColor: COLORS.grayBorder }}
                >
                  <View
                    className="h-full rounded-full"
                    style={{
                      width: `${progress}%`,
                      backgroundColor: goal.completed
                        ? COLORS.green
                        : goal.color,
                    }}
                  />
                </View>
                {isOverAchieved && (
                  <Text
                    className="text-xs mt-1 font-semibold"
                    style={{ color: COLORS.green }}
                  >
                    🎉 Over-achieved by{" "}
                    {Math.round(goal.current - goal.target)} {goal.unit}!
                  </Text>
                )}
              </View>

              {/* Progress Controls */}
              <View className="flex-row items-center space-x-3">
                <TouchableOpacity
                  className="w-10 h-10 rounded-full justify-center items-center"
                  style={{ backgroundColor: COLORS.grayLight }}
                  onPress={() =>
                    updateProgress(goal.id, goal.current - 1)
                  }
                >
                  <Icon name="minus" size={20} color={goal.color} />
                </TouchableOpacity>
                <TextInput
                  className="w-16 h-10 rounded-lg text-center text-base"
                  style={{
                    borderWidth: 1,
                    borderColor: COLORS.grayBorder,
                    color: "#000",
                  }}
                  value={goal.current.toString()}
                  onChangeText={(text) => {
                    const value = parseFloat(text) || 0;
                    updateProgress(goal.id, value);
                  }}
                  keyboardType="numeric"
                />
                <TouchableOpacity
                  className="w-10 h-10 rounded-full justify-center items-center"
                  style={{ backgroundColor: COLORS.grayLight }}
                  onPress={() =>
                    updateProgress(goal.id, goal.current + 1)
                  }
                >
                  <Icon name="plus" size={20} color={goal.color} />
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-1 flex-row items-center justify-center rounded-lg px-4 py-2"
                  style={{
                    backgroundColor: goal.completed
                      ? COLORS.green + "20"
                      : COLORS.grayLight,
                  }}
                  onPress={() => toggleCompletion(goal.id)}
                >
                  <Icon
                    name={
                      goal.completed
                        ? "check-circle"
                        : "checkbox-blank-circle-outline"
                    }
                    size={24}
                    color={goal.completed ? COLORS.green : COLORS.grayMedium}
                  />
                  <Text
                    className="text-sm font-semibold ml-2"
                    style={{
                      color: goal.completed ? COLORS.green : COLORS.grayText,
                    }}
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
        <View
          className="flex-1 justify-center items-center"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <View className="w-11/12 max-w-md rounded-2xl p-6 bg-white">
            <View className="flex-row justify-between items-center mb-5">
              <Text className="text-xl font-bold text-black">
                Add New Goal
              </Text>
              <TouchableOpacity
                onPress={() => setIsAddModalVisible(false)}
                className="p-1"
              >
                <Icon name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            <TextInput
              className="rounded-xl px-3 py-3 mb-3 text-base"
              style={{ backgroundColor: COLORS.inputBg, color: "#000" }}
              placeholder="Goal Title (e.g., Running Distance)"
              value={newGoal.title}
              onChangeText={(text) =>
                setNewGoal((prev) => ({ ...prev, title: text }))
              }
              placeholderTextColor={COLORS.grayText}
            />

            <TextInput
              className="rounded-xl px-3 py-3 mb-3 text-base"
              style={{ backgroundColor: COLORS.inputBg, color: "#000" }}
              placeholder="Target Value (e.g., 25)"
              value={newGoal.target}
              onChangeText={(text) =>
                setNewGoal((prev) => ({ ...prev, target: text }))
              }
              keyboardType="numeric"
              placeholderTextColor={COLORS.grayText}
            />

            <TextInput
              className="rounded-xl px-3 py-3 mb-3 text-base"
              style={{ backgroundColor: COLORS.inputBg, color: "#000" }}
              placeholder="Unit (e.g., km, hours, sessions)"
              value={newGoal.unit}
              onChangeText={(text) =>
                setNewGoal((prev) => ({ ...prev, unit: text }))
              }
              placeholderTextColor={COLORS.grayText}
            />

            <TouchableOpacity
              className="rounded-xl py-3 items-center mt-2"
              style={{ backgroundColor: COLORS.primary }}
              onPress={addGoal}
            >
              <Text className="text-base font-semibold text-white">
                Add Goal
              </Text>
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
        <View
          className="flex-1 justify-center items-center"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <View className="w-11/12 max-w-md rounded-2xl p-6 bg-white">
            <View className="flex-row justify-between items-center mb-5">
              <Text className="text-xl font-bold text-black">
                Edit Goal
              </Text>
              <TouchableOpacity
                onPress={() => setIsEditModalVisible(false)}
                className="p-1"
              >
                <Icon name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            {editingGoal && (
              <>
                <TextInput
                  className="rounded-xl px-3 py-3 mb-3 text-base"
                  style={{ backgroundColor: COLORS.inputBg, color: "#000" }}
                  placeholder="Goal Title"
                  value={editingGoal.title}
                  onChangeText={(text) =>
                    setEditingGoal((prev) =>
                      prev ? { ...prev, title: text } : prev
                    )
                  }
                  placeholderTextColor={COLORS.grayText}
                />

                <TextInput
                  className="rounded-xl px-3 py-3 mb-3 text-base"
                  style={{ backgroundColor: COLORS.inputBg, color: "#000" }}
                  placeholder="Target Value"
                  value={editingGoal.target.toString()}
                  onChangeText={(text) =>
                    setEditingGoal((prev) =>
                      prev
                        ? {
                            ...prev,
                            target: parseFloat(text) || 0,
                          }
                        : prev
                    )
                  }
                  keyboardType="numeric"
                  placeholderTextColor={COLORS.grayText}
                />

                <TouchableOpacity
                  className="rounded-xl py-3 items-center mt-2"
                  style={{ backgroundColor: COLORS.primary }}
                  onPress={updateGoal}
                >
                  <Text className="text-base font-semibold text-white">
                    Update Goal
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
