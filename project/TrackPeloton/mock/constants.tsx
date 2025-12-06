import { SessionCardProps } from '@/components/SessionCard';
import { FirebaseAuthUser } from '@/types/authTypes';
import { Athlete } from '@/types/liveTrackingTypes';
import { Timestamp } from '@react-native-firebase/firestore';
import { User } from '@react-native-google-signin/google-signin';

// Re-export performance data
export * from './performanceData';

// Generated mock data by AI.
// Chat-GPT 4.1
export const sessionCards: SessionCardProps[] = [
  {
    cardTitle: 'Morning Ride',
    time: {
      startTime: new Date('2025-09-09T06:00:00'),
      endTime: new Date('2025-09-09T07:00:00'),
    },
    location: {
      locationName: 'Central Park',
      latitude: 40.785091,
      longitude: -73.968285,
    },
    coachNote: 'Focus on cadence.',
    timeFormat: 24,
    permissionLevel: 2,
    isTracking: true,
  },
  {
    cardTitle: 'Interval Training',
    time: {
      startTime: new Date('2025-09-09T08:00:00'),
      endTime: new Date('2025-09-09T09:00:00'),
    },
    location: {
      locationName: 'Track Field',
      latitude: 40.810109,
      longitude: -73.95707,
    },
    coachNote: 'Alternate sprints and recovery.',
    timeFormat: 12,
    permissionLevel: 3,
    isTracking: false,
  },
  {
    cardTitle: 'Hill Climb',
    time: {
      startTime: new Date('2025-09-09T10:00:00'),
      endTime: new Date('2025-09-09T11:30:00'),
    },
    location: {
      locationName: 'Bear Mountain',
      latitude: 41.3129,
      longitude: -73.9887,
    },
    coachNote: 'Push hard on the ascent.',
    timeFormat: 24,
    permissionLevel: 1,
    isTracking: false,
  },
  {
    cardTitle: 'Recovery Spin',
    time: {
      startTime: new Date('2025-09-09T12:00:00'),
      endTime: new Date('2025-09-09T12:45:00'),
    },
    location: {
      locationName: 'Gym',
      latitude: 40.750504,
      longitude: -73.993439,
    },
    coachNote: 'Keep heart rate low.',
    timeFormat: 12,
    permissionLevel: 0,
    isTracking: false,
  },
  {
    cardTitle: 'Evening Ride',
    time: {
      startTime: new Date('2025-09-09T18:00:00'),
      endTime: new Date('2025-09-09T19:30:00'),
    },
    location: {
      locationName: 'Hudson River Greenway',
      latitude: 40.771133,
      longitude: -73.988145,
    },
    coachNote: 'Enjoy the sunset.',
    timeFormat: 24,
    permissionLevel: 2,
    isTracking: true,
  },
  {
    cardTitle: 'Sprint Session',
    time: {
      startTime: new Date('2025-09-10T07:00:00'),
      endTime: new Date('2025-09-10T07:45:00'),
    },
    location: {
      locationName: 'Local Track',
      latitude: 40.820045,
      longitude: -73.949272,
    },
    coachNote: 'Max effort sprints.',
    timeFormat: 12,
    permissionLevel: 3,
    isTracking: false,
  },
  {
    cardTitle: 'Long Distance',
    time: {
      startTime: new Date('2025-09-10T09:00:00'),
      endTime: new Date('2025-09-10T12:00:00'),
    },
    location: {
      locationName: 'City Loop',
      latitude: 40.73061,
      longitude: -73.935242,
    },
    coachNote: 'Steady pace, hydrate.',
    timeFormat: 24,
    permissionLevel: 1,
    isTracking: true,
  },
  {
    cardTitle: 'Team Ride',
    time: {
      startTime: new Date('2025-09-10T15:00:00'),
      endTime: new Date('2025-09-10T17:00:00'),
    },
    location: {
      locationName: 'Prospect Park',
      latitude: 40.660204,
      longitude: -73.968956,
    },
    coachNote: 'Work on drafting.',
    timeFormat: 12,
    permissionLevel: 2,
    isTracking: false,
  },
  {
    cardTitle: 'Night Ride',
    time: {
      startTime: new Date('2025-09-10T20:00:00'),
      endTime: new Date('2025-09-10T21:00:00'),
    },
    location: {
      locationName: 'Downtown',
      latitude: 40.706192,
      longitude: -74.008874,
    },
    coachNote: 'Use lights, stay safe.',
    timeFormat: 24,
    permissionLevel: 0,
    isTracking: false,
  },
  {
    cardTitle: 'Skills Practice',
    time: {
      startTime: new Date('2025-09-11T08:00:00'),
      endTime: new Date('2025-09-11T09:00:00'),
    },
    location: {
      locationName: 'Parking Lot',
      latitude: 40.754932,
      longitude: -73.984016,
    },
    coachNote: 'Focus on cornering.',
    timeFormat: 12,
    permissionLevel: 3,
    isTracking: true,
  },
];

export const MOCK_USER: FirebaseAuthUser = {
  email: 'mockUser@example.com',
  name: 'John Doe',
  role: 'athlete',
  lastSignedIn: Timestamp.now(),
  id: 'user_12345',
  updatedAt: Timestamp.now(),
  createdAt: Timestamp.now(),
};

export const MOCK_GOOGLE_USER: User = {
  user: {
    id: 'user_12345',
    name: 'John Doe',
    email: 'mockUser@example.com',
    photo: 'https://example.com/photo.jpg',
    familyName: 'Doe',
    givenName: 'John',
  },
  scopes: ['email', 'profile', 'openid'],
  idToken: 'mock_id_token_12345',
  serverAuthCode: null,
};

export const MOCK_ATHLETE_LIVE_TRACKING: Athlete[] = [
  // Demo athlete list (to be fetched from Firestore later)
  { id: 'a1', name: 'John Doe' },
  { id: 'a2', name: 'Jane Doe' },
  { id: 'a3', name: 'Sam Smith' },
  { id: 'a4', name: 'Alice Johnson' },
  { id: 'a5', name: 'Bob Brown' },
  { id: 'a6', name: 'Charlie Davis' },
  { id: 'a7', name: 'Diana Evans' },
  { id: 'a8', name: 'Frank Green' },
  { id: 'a9', name: 'Grace Harris' },
  { id: 'a10', name: 'Henry Lee' },
];
