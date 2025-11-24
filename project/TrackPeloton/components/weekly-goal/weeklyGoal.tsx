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
import { useState, useCallback, useMemo } from "react";
import { Alert } from "react-native";
// Goal Types
export type GoalType = "distance" | "duration" | "sessions" | "custom";

export interface WeeklyGoal {
  id: string;
  type: GoalType;
  title: string;
  target: number;
  current: number;
  unit: string;
  icon: any;
  color: string;
  completed: boolean;
}

// Colors
export const COLORS = {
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

// Preset goals
export const PRESET_GOALS = [
  {
    title: "Running Distance",
    target: 20,
    unit: "km",
    type: "distance" as GoalType,
    icon: "run",
    color: COLORS.primary,
    label: "Running",
  },
  {
    title: "Workout Sessions",
    target: 5,
    unit: "sessions",
    type: "sessions" as GoalType,
    icon: "dumbbell",
    color: COLORS.orange,
    label: "Workouts",
  },
  {
    title: "Training Time",
    target: 10,
    unit: "hours",
    type: "duration" as GoalType,
    icon: "clock-outline",
    color: COLORS.purple,
    label: "Duration",
  },
];

// Calculate week range
export const getCurrentWeekRange = () => {
  const today = new Date();
  const day = today.getDay();
  const start = new Date(today);
  start.setDate(today.getDate() - day);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const fmt = (d: Date) => `${months[d.getMonth()]} ${d.getDate()}`;

  return `${fmt(start)} - ${fmt(end)}`;
};

export interface PresetGoal {
  title: string;
  target: number;
  unit: string;
  type: GoalType;
  icon: string;
  color: string;
  label?: string;
}

/**
 * Main weekly goal logic
 */
export function useWeeklyGoalLogic() {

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

  // Stats memo
  const stats = useMemo(() => {
    const count = goals.length;
    const completed = goals.filter((g) => g.completed).length;
    const overallProgress = count ? Math.round((completed / count) * 100) : 0;
    const averageProgress = count
      ? Math.round(goals.reduce((s, g) => s + (g.current / g.target) * 100, 0) / count)
      : 0;
    return { totalGoals: count, completedGoals: completed, overallProgress, averageProgress };
  }, [goals]);

  // Update progress
  const updateProgress = useCallback((id: string, value: number) => {
    setGoals((prev) =>
      prev.map((g) =>
        g.id === id
          ? {
              ...g,
              current: Math.max(0, Math.min(value, g.target * 1.5)),
              completed: value >= g.target,
            }
          : g
      )
    );
  }, []);

  // Toggle completion
  const toggleCompletion = useCallback((id: string) => {
    setGoals((prev) =>
      prev.map((g) =>
        g.id === id
          ? {
              ...g,
              completed: !g.completed,
              current: !g.completed ? g.target : g.current,
            }
          : g
      )
    );
  }, []);

  // Add new goal
  const addGoal = useCallback(() => {
    if (!newGoal.title || !newGoal.target || !newGoal.unit) {
      Alert.alert("Error", "Please fill all fields");
      return;
    }

    const icons = ["target", "trophy", "star", "flag-checkered", "bullseye"];
    const colors = [COLORS.primary, COLORS.orange, COLORS.purple, COLORS.blue, COLORS.red];

    const g: WeeklyGoal = {
      id: Date.now().toString(),
      title: newGoal.title,
      target: parseFloat(newGoal.target),
      current: 0,
      unit: newGoal.unit,
      type: newGoal.type,
      icon: icons[goals.length % icons.length],
      color: colors[goals.length % colors.length],
      completed: false,
    };

    setGoals((prev) => [...prev, g]);
    setNewGoal({ title: "", target: "", unit: "", type: "custom" });
    setIsAddModalVisible(false);
  }, [goals.length, newGoal]);

  // Open edit modal
  const openEditModal = useCallback((goal: WeeklyGoal) => {
    setEditingGoal(goal);
    setIsEditModalVisible(true);
  }, []);

  // Update existing goal
  const updateGoal = useCallback(() => {
    if (!editingGoal) return;
    setGoals((prev) =>
      prev.map((g) => (g.id === editingGoal.id ? { ...g, ...editingGoal } : g))
    );
    setIsEditModalVisible(false);
    setEditingGoal(null);
  }, [editingGoal]);

  // Delete goal
  const deleteGoal = useCallback((id: string) => {
    Alert.alert("Delete Goal", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => setGoals((prev) => prev.filter((g) => g.id !== id)),
      },
    ]);
  }, []);

  // Add preset goal
  const addPresetGoal = useCallback(
  (preset: PresetGoal) => {
      const goal: WeeklyGoal = {
        id: Date.now().toString(),
        ...preset,
        current: 0,
        completed: false,
      };
      setGoals((prev) => [...prev, goal]);
    },
    []
  );

  return {
    goals,
    stats,
    isAddModalVisible,
    isEditModalVisible,
    editingGoal,
    newGoal,

    setNewGoal,
    setIsAddModalVisible,
    setIsEditModalVisible,
    setEditingGoal,

    updateProgress,
    toggleCompletion,
    addGoal,
    openEditModal,
    updateGoal,
    deleteGoal,
    addPresetGoal,
  };
}
