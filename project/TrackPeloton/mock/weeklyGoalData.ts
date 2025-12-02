import type { WeeklyGoal, PresetGoal } from '@/types/goalTypes';

/**
 * Weekly Goal Color Palette
 */
export const COLORS = {
  primary: '#468189',
  orange: '#E67E22',
  purple: '#9B59B6',
  blue: '#3498DB',
  green: '#27AE60',
  red: '#E74C3C',

  grayBorder: '#E0E0E0',
  grayBackground: '#F8F9FA',
  grayLight: '#F1F3F4',
  grayMedium: '#ccc',
  grayText: '#666',
  grayTextLight: '#999',
  grayTextLighter: '#ccc',
  inputBg: '#F1F3F4',
};

/**
 * Preset goals for quick-add
 */
export const PRESET_GOALS: PresetGoal[] = [
  {
    title: 'Running Distance',
    target: 20,
    unit: 'km',
    type: 'distance',
    icon: 'run',
    color: COLORS.primary,
    label: 'Running',
  },
  {
    title: 'Workout Sessions',
    target: 5,
    unit: 'sessions',
    type: 'sessions',
    icon: 'dumbbell',
    color: COLORS.orange,
    label: 'Workouts',
  },
  {
    title: 'Training Time',
    target: 10,
    unit: 'hours',
    type: 'duration',
    icon: 'clock-outline',
    color: COLORS.purple,
    label: 'Duration',
  },
];

/**
 * Initial mock goals displayed on first load
 */
export const INITIAL_GOALS: WeeklyGoal[] = [
  {
    id: '1',
    type: 'distance',
    title: 'Running Distance',
    target: 25,
    current: 15,
    unit: 'km',
    icon: 'run',
    color: COLORS.primary,
    completed: false,
  },
  {
    id: '2',
    type: 'sessions',
    title: 'Workout Sessions',
    target: 5,
    current: 3,
    unit: 'sessions',
    icon: 'dumbbell',
    color: COLORS.orange,
    completed: false,
  },
  {
    id: '3',
    type: 'duration',
    title: 'Training Time',
    target: 10,
    current: 6,
    unit: 'hours',
    icon: 'clock-outline',
    color: COLORS.purple,
    completed: false,
  },
];
