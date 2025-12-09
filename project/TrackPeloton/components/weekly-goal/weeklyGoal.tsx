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
import { useSession } from "@/context/authContext";
import {
  addDocument,
  DB,
  listenToCollection
} from "@/firebase/firestoreFunctions";
import { COLORS } from "@/mock/weeklyGoalData";
import type { PresetGoal, WeeklyGoal } from "@/types/goalTypes";
import * as RNFB_DB from "@react-native-firebase/firestore";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";
// Goal Types
export type GoalType = "distance" | "duration" | "sessions" | "custom";


// Calculate week range
export const getCurrentWeekRange = () => {
  const today = new Date();
  const day = today.getDay();
  const start = new Date(today);
  start.setDate(today.getDate() - day);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const fmt = (d: Date) => `${months[d.getMonth()]} ${d.getDate()}`;

  return `${fmt(start)} - ${fmt(end)}`;
};

/**
 * Main weekly goal logic
 */
export function useWeeklyGoalLogic() {
  const { userData } = useSession();

  // Start with empty list; Firestore listener will populate athlete-specific goals
  const [goals, setGoals] = useState<WeeklyGoal[]>([]);

  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editingGoal, setEditingGoal] = useState<WeeklyGoal | null>(null);
  const [newGoal, setNewGoal] = useState({
    title: '',
    target: '',
    unit: '',
    type: 'custom' as GoalType,
  });

  // Load/save goals for current athlete from Firestore
  useEffect(() => {
    if (!userData?.id) return;

    const q = RNFB_DB.query(
      RNFB_DB.collection(DB, "weeklyGoals"),
      RNFB_DB.where("athleteId", "==", userData.id)
    );

    const unsubscribe = listenToCollection<WeeklyGoal>(
      (docs) => {
        // Ensure numeric values and boolean are normalized
        const mapped = docs.map((d: any) => ({
          id: d.id,
          type: d.type,
          title: d.title,
          target: Number(d.target) || 0,
          current: Number(d.current) || 0,
          unit: d.unit || "",
          icon: d.icon,
          color: d.color || COLORS.primary,
          completed: !!d.completed,
        } as WeeklyGoal));
        setGoals(mapped);
      },
      "weeklyGoals",
      q as any,
      false
    );

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [userData?.id]);

  // Listen to archived/completed goals (history) for this athlete
  const [completions, setCompletions] = useState<any[]>([]);
  useEffect(() => {
    if (!userData?.id) return;

    const q = RNFB_DB.query(
      RNFB_DB.collection(DB, "goalCompletions"),
      RNFB_DB.where("athleteId", "==", userData.id)
    );

    const unsub = listenToCollection<any>(
      (docs) => {
        setCompletions(docs as any[]);
      },
      "goalCompletions",
      q as any,
      false
    );

    return () => {
      if (unsub) unsub();
    };
  }, [userData?.id]);

  // Stats memo — include historical completions so counts update when completions load
  const stats = useMemo(() => {
    const count = goals.length;
    const activeCompleted = goals.filter((g) => g.completed).length;
    const completed = activeCompleted + (completions ? completions.length : 0);

    // averageProgress: average percent completion of active goals
    const averageProgress = count
      ? Math.round(
          goals.reduce((s, g) => s + Math.min((g.current / (g.target || 1)) * 100, 100), 0) / count
        )
      : 0;

    // overallProgress: use averageProgress (keeps percentage meaningful even when historical completions exist)
    const overallProgress = averageProgress;

    return { totalGoals: count, completedGoals: completed, overallProgress, averageProgress };
  }, [goals, completions]);

  // Update progress (persist to Firestore)
  const updateProgress = useCallback(
    async (id: string, value: number) => {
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

      try {
        const goal = goals.find((g) => g.id === id);
        if (!goal) return;
        // Use direct RNFB calls to ensure correct doc path
        await RNFB_DB.setDoc(
          RNFB_DB.doc(DB, "weeklyGoals", id),
          {
            current: Math.max(0, Math.min(value, goal.target * 1.5)),
            completed: value >= goal.target,
          },
          { merge: true }
        );
      } catch (e) {
        console.error("Failed to update goal progress:", e);
      }
    },
    [goals]
  );

  // Toggle completion (persist)
  const toggleCompletion = useCallback(
    async (id: string) => {
      // Find goal locally first
      const goal = goals.find((g) => g.id === id);
      if (!goal) return;

      const newCompleted = !goal.completed;
      const newCurrent = newCompleted ? goal.target : goal.current;

      // If marking completed => archive then remove
      if (newCompleted) {
        try {
          // Create an archival record for tracking
          const completionRecord = {
            athleteId: userData?.id || null,
            goalId: id,
            title: goal.title,
            type: goal.type,
            unit: goal.unit,
            target: goal.target,
            achieved: newCurrent,
            icon: goal.icon,
            color: goal.color,
            completedAt: new Date().toISOString(),
          } as any;

          // Save archive
          await addDocument(completionRecord, "goalCompletions");

          // Delete original goal doc
          await RNFB_DB.deleteDoc(RNFB_DB.doc(DB, "weeklyGoals", id));

          // Optimistically remove locally
          setGoals((prev) => prev.filter((g) => g.id !== id));
        } catch (e) {
          console.error("Failed to archive & remove completed goal:", e);
          Alert.alert("Error", "Failed to complete goal. Please try again.");
        }
        return;
      }

      // If un-completing, update the existing doc
      setGoals((prev) =>
        prev.map((g) => (g.id === id ? { ...g, completed: false, current: newCurrent } : g))
      );

      try {
        await RNFB_DB.setDoc(
          RNFB_DB.doc(DB, "weeklyGoals", id),
          { completed: false, current: newCurrent },
          { merge: true }
        );
      } catch (e) {
        console.error("Failed to toggle completion:", e);
      }
    },
    [goals]
  );

  // Add new goal (persist to Firestore)
  const addGoal = useCallback(
    async ( ) => {
      if (!newGoal.title || !newGoal.target || !newGoal.unit) {
        Alert.alert("Error", "Please fill all fields");
        return;
      }

      const icons = ["target", "trophy", "star", "flag-checkered", "bullseye"];
      const colors = [COLORS.primary, COLORS.orange, COLORS.purple, COLORS.blue, COLORS.red];

      const payload = {
        title: newGoal.title,
        target: parseFloat(newGoal.target),
        current: 0,
        unit: newGoal.unit,
        type: newGoal.type,
        icon: icons[goals.length % icons.length],
        color: colors[goals.length % colors.length],
        completed: false,
        athleteId: userData?.id || null,
      } as any;

      try {
        await addDocument(payload, "weeklyGoals");
        // Rely on listener to update local state
        setNewGoal({ title: "", target: "", unit: "", type: "custom" });
        setIsAddModalVisible(false);
      } catch (e) {
        console.error("Failed to add goal:", e);
        Alert.alert("Error", "Failed to add goal. Please try again.");
      }
    },
    [goals.length, newGoal, userData?.id]
  );

  // Open edit modal
  const openEditModal = useCallback((goal: WeeklyGoal) => {
    setEditingGoal(goal);
    setIsEditModalVisible(true);
  }, []);

  // Update existing goal (persist)
  const updateGoal = useCallback(async () => {
    if (!editingGoal) return;
    try {
      // Use setDoc with merge to avoid not-found errors and ensure full update
      await RNFB_DB.setDoc(RNFB_DB.doc(DB, "weeklyGoals", editingGoal.id), editingGoal as any, { merge: true });
      setIsEditModalVisible(false);
      setEditingGoal(null);
      // listener will sync local state
    } catch (e) {
      console.error("Failed to update goal:", e);
      Alert.alert("Error", "Failed to update goal. Please try again.");
    }
  }, [editingGoal]);

  // Delete goal (persist)
  const deleteGoal = useCallback(
    (id: string) => {
      Alert.alert("Delete Goal", "Are you sure?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await RNFB_DB.deleteDoc(RNFB_DB.doc(DB, "weeklyGoals", id));
              // listener will remove it locally
            } catch (e) {
              console.error("Failed to delete goal:", e);
              Alert.alert("Error", "Failed to delete goal. Please try again.");
            }
          },
        },
      ]);
    },
    []
  );

  // Add preset goal
  const addPresetGoal = useCallback(
    async (preset: PresetGoal) => {
      const payload = {
        ...preset,
        current: 0,
        completed: false,
        athleteId: userData?.id || null,
      } as any;

      try {
        await addDocument(payload, "weeklyGoals");
      } catch (e) {
        console.error("Failed to add preset goal:", e);
        Alert.alert("Error", "Failed to add preset goal. Please try again.");
      }
    },
    [userData?.id]
  );

  const result = {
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

  return result;
}
