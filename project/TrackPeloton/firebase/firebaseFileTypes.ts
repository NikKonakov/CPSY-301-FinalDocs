import { SessionCardTime } from "@/components/SessionCard";

export interface FirebaseLocation {
  name: string;
  address: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
}

export interface FirebaseEvent {
  eventTitle: string;
  description: string;
  coachNote: string;

  location: FirebaseLocation;

  startTime: Date; // Firestore Timestamp
  endTime: Date; // Firestore Timestamp

  status: "active" | "cancelled" | "completed";
  category: string;
  maxParticipants: number;
  currentParticipants: number;

  coachId: string;
  coachName: string; // Denormalized for quick access

  createdAt: Date;
  updatedAt: Date;

  participantIds: string[];
}

export interface FirebaseEventParticipant {
  userName: string;
  email: string;
  joinedAt: Date;
  status: "confirmed" | "pending" | "cancelled";
  notes?: string;
}

//Extended athlete type, for coach
export interface FirebaseCoach extends FirebaseAthlete {
  availability: {
    monday: SessionCardTime;
    tuesday: SessionCardTime;
    wednesday: SessionCardTime;
    thursday: SessionCardTime;
    friday: SessionCardTime;
    saturday: SessionCardTime;
    sunday: SessionCardTime;
  };
  bio: string;
  specialities: string[];
  coachStats: {
    rating: number;
    totalEvents: number;
    totalParticipants: number;
  };
}

//Default athlete type
export interface FirebaseAthlete extends FirebaseBaseUser {
  preferences: {
    categories: string[];
    notifications: boolean;
  };
  upcomingEvents: string[];
  athleteStats: {};
}

export interface FirebaseBaseUser extends FirebaseReturnedDocument {
  role: "athlete" | "coach" | "admin";
  email: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  lastSignedIn: Date;
}

//TODO: Implement Performance Metrics for athlete statistics
export interface PerformanceMetrics {
  // Time-based metrics
  totalTrainingTime: number; // Total minutes trained
  averageSessionDuration: number; // Average minutes per session
  longestSession: number; // Longest single session in minutes

  // Frequency metrics
  sessionsThisWeek: number;
  sessionsThisMonth: number;
  sessionsAllTime: number;

  // Streak tracking
  currentStreak: number; // Current consecutive days
  longestStreak: number; // Best streak ever
  lastActiveDate: Date;

  // Consistency metrics
  averageSessionsPerWeek: number;
  trainingDaysPercentage: number; // % of days trained in last 30 days
}

//TODO: Implement Best Metrics for athletes
export interface PersonalBest {
  metric: string; // e.g., "5K Run Time", "Max Distance"
  value: number; // The actual value
  unit: string; // e.g., "minutes", "km", "kg"
  achievedAt: Date; // When this PB was set
  eventId?: string; // Optional: which event it was achieved in
  previousBest?: number; // Previous record for comparison
  improvementPercentage?: number; // % improvement from previous
}

export interface FirebaseReturnedDocument {
  id: string;
}

export interface FirebaseAthleteMonthlyStats {}

export interface FirebaseAthleteYearlyStats {}
