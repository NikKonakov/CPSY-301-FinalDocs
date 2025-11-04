import { MyPerformanceCardProps } from "@/types/sessionTypes";
import { Timestamp } from "@react-native-firebase/firestore";

/**
 * Mock performance data for MyPerformanceCard component
 * Generated for testing and development purposes
 */

// Helper function to create a Date representing duration in milliseconds
const durationMs = (
  hours: number,
  minutes: number,
  seconds: number = 0
): Date => {
  return new Date(hours * 3600000 + minutes * 60000 + seconds * 1000);
};

export const MOCK_PERFORMANCE_SESSIONS: MyPerformanceCardProps[] = [
  {
    id: "session_001",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    trainingDate: new Date("2025-11-03T08:05:00"),
    avgPower: 189,
    distance: 42.5,
    elapsedTime: durationMs(1, 24, 30), // 1h 24m 30s
    pausedTime: durationMs(0, 5, 15), // 5m 15s
    startTime: new Date("2025-11-03T08:05:00"),
    endTime: new Date("2025-11-03T09:29:30"),
    avgHeartRate: 138,
    avgSpeed: 28.5,
    avgCadence: 85,
    coachFeedback:
      "Strong ride today! Your power output was consistent throughout. Focus on maintaining cadence during climbs.",
    powerUnit: "W",
    distanceUnit: "km",
    speedUnit: "km/h",
    heartRateUnit: "bpm",
    cadenceUnit: "rpm",
  },
  {
    id: "session_002",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    trainingDate: new Date("2025-11-02T16:30:00"),
    avgPower: 245,
    distance: 28.3,
    elapsedTime: durationMs(1, 15, 0), // 1h 15m
    pausedTime: durationMs(0, 8, 30), // 8m 30s
    startTime: new Date("2025-11-02T16:30:00"),
    endTime: new Date("2025-11-02T17:45:00"),
    avgHeartRate: 162,
    avgSpeed: 22.6,
    avgCadence: 78,
    coachFeedback:
      "Excellent effort on the intervals! Your power output during the climbs showed great improvement. Keep this up!",
    powerUnit: "W",
    distanceUnit: "km",
    speedUnit: "km/h",
    heartRateUnit: "bpm",
    cadenceUnit: "rpm",
  },
  {
    id: "session_003",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    trainingDate: new Date("2025-11-01T10:00:00"),
    avgPower: 125,
    distance: 25.0,
    elapsedTime: durationMs(1, 0, 0), // 1h
    pausedTime: durationMs(0, 2, 0), // 2m
    startTime: new Date("2025-11-01T10:00:00"),
    endTime: new Date("2025-11-01T11:00:00"),
    avgHeartRate: 115,
    avgSpeed: 25.0,
    avgCadence: 82,
    coachFeedback:
      "Perfect recovery pace. Your heart rate stayed in zone 2 as planned. Well done!",
    powerUnit: "W",
    distanceUnit: "km",
    speedUnit: "km/h",
    heartRateUnit: "bpm",
    cadenceUnit: "rpm",
  },
  {
    id: "session_004",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    trainingDate: new Date("2025-10-31T07:00:00"),
    avgPower: 310,
    distance: 18.5,
    elapsedTime: durationMs(0, 45, 30), // 45m 30s
    pausedTime: durationMs(0, 12, 0), // 12m (rest between sprints)
    startTime: new Date("2025-10-31T07:00:00"),
    endTime: new Date("2025-10-31T07:45:30"),
    avgHeartRate: 175,
    avgSpeed: 24.4,
    avgCadence: 95,
    coachFeedback:
      "Impressive sprint efforts! Your peak power was outstanding. Focus on maintaining form during max efforts.",
    powerUnit: "W",
    distanceUnit: "km",
    speedUnit: "km/h",
    heartRateUnit: "bpm",
    cadenceUnit: "rpm",
  },
  {
    id: "session_005",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    trainingDate: new Date("2025-10-30T09:00:00"),
    avgPower: 172,
    distance: 85.2,
    elapsedTime: durationMs(3, 10, 15), // 3h 10m 15s
    pausedTime: durationMs(0, 15, 45), // 15m 45s (stops for water/snacks)
    startTime: new Date("2025-10-30T09:00:00"),
    endTime: new Date("2025-10-30T12:10:15"),
    avgHeartRate: 142,
    avgSpeed: 26.8,
    avgCadence: 83,
    coachFeedback:
      "Great endurance work! You maintained consistent power throughout the ride. Excellent pacing strategy.",
    powerUnit: "W",
    distanceUnit: "km",
    speedUnit: "km/h",
    heartRateUnit: "bpm",
    cadenceUnit: "rpm",
  },
  {
    id: "session_006",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    trainingDate: new Date("2025-10-29T17:00:00"),
    avgPower: 268,
    distance: 40.0,
    elapsedTime: durationMs(1, 0, 0), // 1h exactly
    pausedTime: durationMs(0, 0, 0), // No stops
    startTime: new Date("2025-10-29T17:00:00"),
    endTime: new Date("2025-10-29T18:00:00"),
    avgHeartRate: 168,
    avgSpeed: 40.0,
    avgCadence: 92,
    coachFeedback:
      "Personal best! Your FTP is definitely improving. Focus on aerodynamic position for even better results.",
    powerUnit: "W",
    distanceUnit: "km",
    speedUnit: "km/h",
    heartRateUnit: "bpm",
    cadenceUnit: "rpm",
  },
  {
    id: "session_007",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    trainingDate: new Date("2025-10-28T11:30:00"),
    avgPower: 98,
    distance: 15.0,
    elapsedTime: durationMs(0, 40, 0), // 40m
    pausedTime: durationMs(0, 1, 30), // 1m 30s
    startTime: new Date("2025-10-28T11:30:00"),
    endTime: new Date("2025-10-28T12:10:00"),
    avgHeartRate: 105,
    avgSpeed: 22.5,
    avgCadence: 80,
    coachFeedback: null, // No feedback for this session
    powerUnit: "W",
    distanceUnit: "km",
    speedUnit: "km/h",
    heartRateUnit: "bpm",
    cadenceUnit: "rpm",
  },
  {
    id: "session_008",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    trainingDate: new Date("2025-10-27T06:00:00"),
    avgPower: 220,
    distance: 35.8,
    elapsedTime: durationMs(1, 30, 0), // 1h 30m
    pausedTime: durationMs(0, 6, 0), // 6m
    startTime: new Date("2025-10-27T06:00:00"),
    endTime: new Date("2025-10-27T07:30:00"),
    avgHeartRate: 155,
    avgSpeed: 23.9,
    avgCadence: 86,
    coachFeedback:
      "Solid tempo work! Your lactate threshold is improving. Keep building this base fitness.",
    powerUnit: "W",
    distanceUnit: "km",
    speedUnit: "km/h",
    heartRateUnit: "bpm",
    cadenceUnit: "rpm",
  },
  {
    id: "session_009",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    trainingDate: new Date("2025-10-26T14:00:00"),
    avgPower: 195,
    distance: 52.0,
    elapsedTime: durationMs(2, 0, 0), // 2h
    pausedTime: durationMs(0, 10, 0), // 10m
    startTime: new Date("2025-10-26T14:00:00"),
    endTime: new Date("2025-10-26T16:00:00"),
    avgHeartRate: 148,
    avgSpeed: 26.0,
    avgCadence: 84,
    coachFeedback:
      "Great teamwork in the group! Your drafting technique is improving. Remember to call out hazards.",
    powerUnit: "W",
    distanceUnit: "km",
    speedUnit: "km/h",
    heartRateUnit: "bpm",
    cadenceUnit: "rpm",
  },
  {
    id: "session_010",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    trainingDate: new Date("2025-10-25T08:30:00"),
    avgPower: 235,
    distance: 32.5,
    elapsedTime: durationMs(1, 45, 30), // 1h 45m 30s
    pausedTime: durationMs(0, 7, 15), // 7m 15s
    startTime: new Date("2025-10-25T08:30:00"),
    endTime: new Date("2025-10-25T10:16:00"),
    avgHeartRate: 158,
    avgSpeed: 18.6,
    avgCadence: 72,
    coachFeedback:
      "Excellent climbing performance! Your power-to-weight ratio is trending upward. Focus on cadence in steep sections.",
    powerUnit: "W",
    distanceUnit: "km",
    speedUnit: "km/h",
    heartRateUnit: "bpm",
    cadenceUnit: "rpm",
  },
];

/**
 * Get a single mock performance session by ID
 */
export const getMockSessionById = (
  id: string
): MyPerformanceCardProps | undefined => {
  return MOCK_PERFORMANCE_SESSIONS.find((session) => session.id === id);
};

/**
 * Get mock sessions within a date range
 */
export const getMockSessionsByDateRange = (
  startDate: Date,
  endDate: Date
): MyPerformanceCardProps[] => {
  return MOCK_PERFORMANCE_SESSIONS.filter((session) => {
    if (!session.trainingDate) return false;
    return session.trainingDate >= startDate && session.trainingDate <= endDate;
  });
};

/**
 * Get most recent mock sessions
 */
export const getRecentMockSessions = (
  count: number = 5
): MyPerformanceCardProps[] => {
  return MOCK_PERFORMANCE_SESSIONS.slice(0, count);
};
