import { FirebaseBaseDocument } from './dbTypes';

export type TeamSession = {
  id: string;
  teamId: string;
  teamName: string;
  teamColor?: string;
  title: string;
  cardTitle?: string;
  startAt: Date;
  endAt: Date;
  location?: string;
  coachNote?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
};

export type TeamSessionCreate = Omit<
  TeamSession,
  'id' | 'createdAt' | 'updatedAt'
>;

export type TeamSessionPatch = Partial<{
  teamId: string;
  teamName: string;
  teamColor?: string;
  title: string;
  cardTitle?: string;
  startAt: Date;
  endAt: Date;
  location?: string;
  coachNote?: string;
  createdBy: string;
}>;

/**
 * Geographic coordinate point
 */
export type Coordinate = {
  latitude: number;
  longitude: number;
};

/**
 * Polyline configuration for map routes
 */
export type MapPolyline = {
  /** Array of coordinates forming the line */
  coordinates: Coordinate[];
  /** Optional unique identifier */
  id?: string;
  /** Line width in pixels */
  width?: number;
  /** Line color (hex, rgb, rgba) */
  color?: string;
  /** Follow Earth's curvature */
  geodesic?: boolean;
};

export interface MyPerformanceCardProps extends FirebaseBaseDocument {
  // Training session date
  trainingDate?: Date | null;

  // Performance metrics
  avgPower?: number | null;
  distance?: number | null;
  elapsedTime?: Date | null; // Duration in milliseconds from epoch
  pausedTime?: Date | null; // Duration in milliseconds from epoch
  startTime?: Date | null;
  endTime?: Date | null;
  avgHeartRate?: number | null;
  avgSpeed?: number | null;
  avgCadence?: number | null;

  // Coach feedback
  coachFeedback?: string | null;

  // Route data
  routeCoordinates?: Coordinate[];

  // Optional units customization
  powerUnit?: string;
  distanceUnit?: string;
  speedUnit?: string;
  heartRateUnit?: string;
  cadenceUnit?: string;
}
