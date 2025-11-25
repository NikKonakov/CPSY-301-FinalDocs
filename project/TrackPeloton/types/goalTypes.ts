/**
 * @fileoverview Type definitions for weekly training goals
 *
 * Contains all reusable TypeScript interfaces and types used for
 * athlete weekly goals, including presets, goal categories,
 * and shared structures for UI + logic.
 */

/**
 * GoalType - Allowed categories for weekly goals.
 *
 * "distance" → running / cycling distance in km  
 * "duration" → active time in hours or minutes  
 * "sessions" → number of workouts  
 * "custom"   → user-defined goal
 */
export type GoalType = "distance" | "duration" | "sessions" | "custom";

/**
 * WeeklyGoal - Represents a single weekly training goal.
 *
 * @property id - Unique identifier for the goal
 * @property type - Category of the goal
 * @property title - Goal name (e.g., "Running Distance")
 * @property target - Target value (e.g., 20 km)
 * @property current - Current progress value
 * @property unit - Unit of measurement (km, hours, sessions)
 * @property icon - Icon name from MaterialCommunityIcons
 * @property color - Display color for UI badges
 * @property completed - Whether the goal has been completed
 */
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

/**
 * PresetGoal - Structure for goals in the Quick Add section.
 *
 * @property title - Display title (e.g., "Training Time")
 * @property target - Default target value
 * @property unit - Measurement unit (e.g., "hours")
 * @property type - Category of the goal
 * @property icon - Icon name for display
 * @property color - Theme color
 * @property label - Optional short label shown in UI
 */
export interface PresetGoal {
  title: string;
  target: number;
  unit: string;
  type: GoalType;
  icon: any;
  color: string;
  label?: string;
}
