/**
 * @fileoverview Coach Home Dashboard - Main screen for coaches
 *
 * This is the primary landing screen for coach users, displaying upcoming training sessions
 * they have created. Uses the useTeamSessionsFeed hook for real-time Firestore updates
 * filtered by the coach's user ID.
 *
 * Features:
 * - Real-time session updates via Firestore listeners (useTeamSessionsFeed)
 * - Automatic filtering by coach (createdBy field)
 * - Date-based filtering (Today/This Week)
 * - Session tracking activation within 30-minute window before session start
 * - Quick navigation to calendar for session management
 * - Quick navigation to performance tracking page
 * - Personalized greeting with coach photo
 * - Team-colored session cards with full session details
 *
 * Data Sources:
 * - Firestore: teamSessions collection (real-time via useTeamSessionsFeed)
 * - Google Sign-In: User profile data (name, photo)
 * - Auth Context: Firebase authenticated user
 *
 * Hook Usage:
 * - useSession(): Get authenticated user data (coach ID)
 * - useTeamSessionsFeed({ createdBy }): Real-time filtered session query
 *   - Filters sessions by coach user ID (createdBy field)
 *   - Provides loading state and error handling
 *   - Automatically sorts by startAt (ascending)
 *   - Real-time listener updates on session changes
 *
 * Navigation:
 * - View in Calendar → /calendar?focusEvent={id} (focus on specific session)
 * - Start Tracking → /performance?sessionId={id} (only within 30-min window)
 * - Create Session → Available in calendar view
 *
 * State Flow:
 * 1. Get authenticated coach user ID from useSession
 * 2. Pass coach ID to useTeamSessionsFeed hook (createdBy filter)
 * 3. Hook creates Firestore listener filtered by createdBy
 * 4. Real-time updates trigger automatic re-renders
 * 5. Map sessions to SessionCardProps for UI rendering
 * 6. Apply UI filters (Today/Week) client-side
 * 7. Enable tracking button based on 30-minute window
 *
 * Filtering Logic:
 * - Firestore Filter: createdBy === coach.id (server-side)
 * - UI Filter: Today vs This Week (client-side)
 * - Tracking Window: ±30 minutes from session start (client-side)
 *
 * Performance Notes:
 * - Single Firestore listener (filtered by createdBy)
 * - Real-time updates only for coach's own sessions
 * - Client-side filtering for responsive UI
 * - Memoized card transformations to prevent unnecessary re-renders
 *
 * TODO: Add session creation flow from this screen
 * TODO: Implement bulk session management (multi-select)
 * TODO: Add session templates for quick creation
 * TODO: Show team roster for each session
 *
 * @module app/(app)/(app-coach)/home
 */

import styles from '@/_utils/css';
import { isNext7Days, isToday } from '@/_utils/dateHelpers';
import { getRandomGreeting } from '@/_utils/randomGreeting';
import GreetingRow from '@/components/GreetingRow';
import { SessionCardProps } from '@/components/SessionCard';
import { SessionCardMapperByDate } from '@/components/SessionCardMapper';
import SessionFilters from '@/components/SessionFilters';
import { IS_TEST_LOGGING_ENABLED } from '@/constants/constants';
import { useSession } from '@/context/authContext';
import { useTheme } from '@/context/themeContext';
import { useTeamSessionsFeed } from '@/hooks/useTeamSessions';
import type { FirebaseReturnedDocument, FirebaseTeamSessionDoc } from '@/types/dbTypes';
import type { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';
import { GoogleSignin, User } from '@react-native-google-signin/google-signin';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, ScrollView, Text, View } from 'react-native';

/**
 * mapFS - Transforms Firestore document to SessionCardProps
 *
 * Transforms raw Firestore session data from useTeamSessionsFeed hook into a structured
 * format for UI consumption in the coach dashboard.
 *
 * Key Transformations:
 * - Converts Firestore Timestamp objects to JavaScript Date objects
 * - Provides safe defaults for optional fields ("Untitled Session", empty location)
 * - Sets coach permission level (3) for full session control
 * - Handles multiple color field names (teamColor, color) for backwards compatibility
 * - Preserves eventId in meta for navigation and session tracking
 *
 * TODO: Move to @/_utils/firestoreMappers.ts to reduce duplication with athlete home
 * TODO: Add actual latitude/longitude from Firestore instead of placeholder zeros
 *
 * @param doc - Firestore document from teamSessions collection (via useTeamSessionsFeed)
 *
 * @returns SessionCardProps with metadata for UI rendering:
 *   - cardTitle: Session name/title (default: "Untitled Session")
 *   - time: Start and end timestamps as Date objects
 *   - location: Location object with name and placeholder coordinates
 *   - coachNote: Optional coaching notes for the session
 *   - timeFormat: 24-hour format (hardcoded)
 *   - permissionLevel: Access level 3 (coach = full control)
 *   - isTracking: Initial tracking state (false, computed by parent)
 *   - teamName: Name of the team this session belongs to
 *   - teamColor: Team color for UI theming (tries teamColor then color field)
 *   - meta.eventId: Firestore document ID for navigation and updates
 *
 * @example
 * const sessionCards = sessions.map(mapFS);
 * // Returns: [{ cardTitle: "Morning Ride", time: { startTime: Date(...), endTime: Date(...) }, ... }]
 */
export function mapFS(
  doc:
    | FirebaseFirestoreTypes.QueryDocumentSnapshot
    | (FirebaseTeamSessionDoc & FirebaseReturnedDocument)
): SessionCardProps & { meta?: { eventId?: string }; teamName?: string } {
  // Handle both Firestore QueryDocumentSnapshot and plain document objects
  const d = ('data' in doc && typeof doc.data === 'function' ? doc.data() : doc) as Record<
    string,
    unknown
  >;
  const docId = 'id' in doc ? (doc.id as string) : undefined;

  // Convert Firestore Timestamps to JavaScript Date objects
  const startAt = d?.startAt as FirebaseFirestoreTypes.Timestamp | undefined;
  const endAt = d?.endAt as FirebaseFirestoreTypes.Timestamp | undefined;
  const start = startAt?.toDate?.() as Date | undefined;
  const end = endAt?.toDate?.() as Date | undefined;

  return {
    cardTitle: String(d?.title ?? 'Untitled Session'),
    time: {
      startTime: start ?? new Date(), // Fallback to current time if missing
      endTime: end ?? new Date(),
    },
    location: d?.location
      ? { locationName: String(d.location), latitude: 0, longitude: 0 }
      : { locationName: '', latitude: 0, longitude: 0 }, // TODO: Add actual lat/lng from Firestore
    coachNote: String(d?.coachNote ?? ''),
    timeFormat: 24, // 24-hour time format
    permissionLevel: 3, // Coach permission level
    isTracking: false, // Initial state, will be computed based on time window
    teamName: String(d?.teamName ?? ''),
    teamColor: String(d?.teamColor ?? d?.color ?? ''), // Fallback to generic color field
    meta: { eventId: docId ?? String(d?.eventId ?? '') }, // Preserve eventId for navigation
  };
}

/**
 * CoachHomeScreen - Coach dashboard component
 *
 * Main dashboard screen for coaches showing upcoming training sessions they've created.
 * Uses useTeamSessionsFeed hook for real-time session updates filtered by creator.
 *
 * Features:
 * - Real-time session updates via Firestore (useTeamSessionsFeed)
 * - Filtered by current coach (createdBy field)
 * - Date-based filtering (Today/This Week)
 * - 30-minute tracking window activation
 * - Quick navigation to calendar for session management
 * - Personalized greeting with coach photo
 * - Session creation and editing capabilities
 *
 * State Management:
 * - googleUserData: Google Sign-In profile (name, photo)
 * - greeting: Random motivational greeting message
 * - cards: Array of session data from Firestore
 * - filter: Current time range filter ("TODAY" | "WEEK")
 * - now: Current time (updates every minute for tracking window calculations)
 * - sessionUser: Firebase auth user data for Firestore queries
 *
 * @returns {JSX.Element} Rendered coach home dashboard with session cards
 */
export default function HomeScreen() {
  // === THEME ===
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  // User data from Google Sign-In for display purposes (name, photo)
  const [googleUserData] = useState<User>(() => {
    const user = GoogleSignin.getCurrentUser() as User;
    return user;
  });

  // Random greeting message (e.g., "Good morning, coach!")
  const [greeting] = useState<string>(getRandomGreeting('coach'));
  if (IS_TEST_LOGGING_ENABLED) {
    console.log('[COACH HOME] Greeting:', greeting);
  }

  // Time range filter: determines which sessions to display
  const [filter, setFilter] = useState<'TODAY' | 'WEEK'>('WEEK');

  // Firebase authenticated user for Firestore queries and filtering
  const { userData: sessionUser } = useSession();

  // === DEBUG LOGGING ===
  if (IS_TEST_LOGGING_ENABLED) {
    try {
      console.log('[COACH HOME] Session user data:', sessionUser);
    } catch (error) {
      console.log('[COACH HOME] Error fetching session user data:', error);
    }
  }

  // Fetch sessions for teams where current user is the coach
  const {
    sessions,
    loading: sessionsLoading,
    error: sessionsError,
  } = useTeamSessionsFeed({
    coachId: sessionUser?.id, // Filter by teams where this user is coach
  });

  // Enhanced debugging - log the actual query parameters and results
  console.log('[COACH HOME] useTeamSessionsFeed params:', {
    coachId: sessionUser?.id,
    loading: sessionsLoading,
    error: sessionsError,
    sessionsCount: sessions?.length || 0,
  });

  // Log raw session data for debugging
  if (sessions?.length) {
    console.log(
      '[COACH HOME] Raw sessions:',
      sessions.map((s) => ({
        id: s.id,
        title: s.title,
        startAt: s.startAt?.toDate?.()?.toISOString(),
        createdBy: s.createdBy,
        teamId: s.teamId,
      }))
    );
  }

  // Transform Firestore documents to SessionCardProps
  const cards = useMemo<SessionCardProps[]>(() => {
    console.log('[COACH HOME] Mapping sessions to cards, count:', sessions?.length || 0);
    const mapped = (sessions || []).map(mapFS);

    // Log mapped cards for debugging
    if (mapped.length) {
      console.log(
        '[COACH HOME] Mapped cards:',
        mapped.map((c) => ({
          cardTitle: c.cardTitle,
          startTime: c.time?.startTime?.toISOString?.(),
          meta: c.meta,
        }))
      );
    }

    return mapped;
  }, [sessions]);
  console.log('[COACH HOME] Cards created:', cards.length);

  // === CURRENT TIME TRACKING ===
  // Current time state: updates every minute to recalculate tracking window availability
  // Used to enable/disable "Start Tracking" button based on 30-minute window
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60 * 1000); // Update every 60 seconds
    return () => clearInterval(interval); // Cleanup on unmount
  }, []);

  /**
   * Check if session start time is within tracking window (30 minutes)
   * Determines when the "Start Tracking" button should be enabled
   *
   * TODO: Import from @/_utils/dateHelpers to reduce duplication
   *
   * @param {Date} start - Session scheduled start time
   * @param {Date} ref - Reference time (usually current time)
   *
   * @returns {boolean} True if the time difference is 30 minutes or less
   *
   * @example
   * // Session starts at 10:00 AM, current time is 9:45 AM
   * isInTrackingWindow(sessionStart, now) // Returns true (15 min difference)
   *
   * // Session starts at 10:00 AM, current time is 9:20 AM
   * isInTrackingWindow(sessionStart, now) // Returns false (40 min difference)
   */
  const isInTrackingWindow = (start: Date, ref: Date): boolean => {
    const diffMin = Math.abs(start.getTime() - ref.getTime()) / (60 * 1000);
    return diffMin <= 30;
  };

  /**
   * Filter sessions based on selected time range (Today or This Week)
   *
   * Memoized Computation: Recalculates only when `cards` or `filter` changes
   * - Prevents unnecessary re-renders and filtering operations
   * - Improves performance when other state updates (e.g., `now` every minute)
   *
   * Filter Options:
   * - "TODAY": Shows only sessions scheduled for today
   * - "WEEK": Shows sessions scheduled within the next 7 days
   *
   * @returns {SessionCardProps[]} Array of filtered session cards
   *
   * Dependencies: [cards, filter]
   */
  const filteredCards = useMemo(() => {
    // Early return for empty data
    if (!cards?.length) {
      console.log('[COACH HOME] No cards to filter');
      return [];
    }

    console.log('[COACH HOME] Filtering cards, total:', cards.length, 'filter:', filter);

    // Debug: log each card's startTime and filter result
    cards.forEach((c, i) => {
      const startTime = c?.time?.startTime;
      const startTimeDate = startTime ? new Date(startTime) : null;
      const isTodayResult = startTimeDate ? isToday(startTimeDate) : false;
      const isNext7DaysResult = startTimeDate ? isNext7Days(startTimeDate) : false;

      console.log(`[COACH HOME] Card ${i}:`, {
        title: c.cardTitle,
        startTime: startTimeDate?.toISOString(),
        isToday: isTodayResult,
        isNext7Days: isNext7DaysResult,
      });
    });

    if (filter === 'TODAY') {
      // Show only today's sessions (12:00 AM - 11:59 PM today)
      const todayFiltered = cards.filter(
        (c) => c?.time?.startTime && isToday(new Date(c.time.startTime))
      );
      console.log('[COACH HOME] TODAY filter result:', todayFiltered.length);
      return todayFiltered;
    }

    // "WEEK" filter - Show sessions in the next 7 days (including today)
    const weekFiltered = cards.filter(
      (c) => c?.time?.startTime && isNext7Days(new Date(c.time.startTime))
    );
    console.log('[COACH HOME] WEEK filter result:', weekFiltered.length);
    return weekFiltered;
  }, [cards, filter]);

  /**
   * Navigate to performance/tracking screen for the selected session
   * Triggered when coach clicks "Start Tracking" button on a session card
   *
   * Only available when session is within tracking window (30 minutes before start)
   * Button is disabled outside this window via `isTracking` prop
   *
   * @param {any} card - Session card data containing:
   *   - time.startTime: Session start time (for validation)
   *   - meta.eventId: Unique session identifier for navigation
   *   - cardTitle: Session name (available for analytics)
   *
   * Navigation:
   * - Target: /(app)/(app-coach)/performance
   * - Params: { sessionId: eventId }
   *
   * @example
   * startTracking({
   *   meta: { eventId: "session-123" },
   *   time: { startTime: new Date() }
   * })
   * // Navigates to performance screen with sessionId=session-123
   */
  const startTracking = (card: SessionCardProps & { id?: string }) => {
    const start = card?.time?.startTime ? new Date(card.time.startTime) : null;
    if (!start) return; // Guard: Require valid start time

    const eventId = card?.meta?.eventId;
    // sessionTitle available for future use (e.g., analytics, logging)
    // const sessionTitle = card?.cardTitle;

    // Navigate to performance/tracking screen with session ID
    router.push({
      pathname: '/(app)/(app-coach)/performance',
      params: eventId ? { sessionId: eventId } : {},
    });
  };

  /**
   * Navigate to calendar screen with the selected session focused
   * Triggered when coach clicks "Open in Calendar" link/button on a session card
   *
   * Allows coach to:
   * - View full session details (athletes, notes, location)
   * - Edit session information
   * - Manage session scheduling
   *
   * @param {any} card - Session card data containing:
   *   - id: Primary session identifier (preferred)
   *   - meta.eventId: Fallback session identifier
   *
   * Navigation:
   * - Target: /calendar
   * - Params: { focusEventId: eventId } - Opens calendar with this session pre-selected
   *
   * @example
   * openInCalendar({ meta: { eventId: "session-456" } })
   * // Navigates to calendar with session-456 highlighted/focused
   */
  const openInCalendar = (
    card: SessionCardProps & { id?: string; meta?: { eventId?: string } }
  ) => {
    const eventId = card?.id ?? card?.meta?.eventId;
    if (!eventId) return; // Guard: Require valid event ID

    // Navigate to calendar with pre-selected session
    router.push({
      pathname: '/calendar',
      params: { focusEventId: String(eventId) },
    });
  };

  /**
   * Transform filtered cards for UI display
   *
   * Memoized Computation: Recalculates when filteredCards or current time (now) changes
   * - Updates every minute as `now` state updates (enables/disables tracking buttons)
   * - Formats session data for optimal UI presentation
   *
   * Transformations:
   * 1. Adds formatted date suffix to card titles (e.g., "Morning Ride • Jan 15")
   * 2. Determines if tracking is available based on 30-minute window
   * 3. Preserves team metadata (name, color) for styling
   * 4. Maintains event metadata for navigation
   *
   * @returns {Array} Enhanced session cards with UI-ready formatting
   *
   * Dependencies: [filteredCards, now]
   * - filteredCards: Changes when sessions are added/removed or filter changes
   * - now: Updates every minute to recalculate tracking availability
   */
  const cardsForUI = useMemo(() => {
    return filteredCards.map((c) => {
      const start = c?.time?.startTime ? new Date(c.time.startTime) : null;

      // Add human-readable date suffix to card title (e.g., "Morning Ride • Jan 15")
      const suffix = start
        ? ` • ${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
        : '';

      return {
        ...c, // Preserve all existing card properties
        meta: 'meta' in c ? (c as { meta?: { eventId?: string } }).meta : undefined, // Event ID for navigation
        teamName: 'teamName' in c ? (c as { teamName?: string }).teamName : undefined, // Team name for display
        teamColor: 'teamColor' in c ? (c as { teamColor?: string }).teamColor : undefined, // Team color for visual styling
        cardTitle: `${c.cardTitle}${suffix}`, // Enhanced title with date
        // Enable "Start Tracking" button if within 30-minute window of start time
        isTracking: start ? isInTrackingWindow(start, now) : false,
      };
    });
  }, [filteredCards, now]);

  // === RENDER ===
  console.log(
    '[COACH HOME] Rendering, filteredCards:',
    filteredCards.length,
    'cardsForUI:',
    cardsForUI.length
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: isDark ? '#000000' : '#ffffff' }}>
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        style={{ backgroundColor: isDark ? '#000000' : '#ffffff' }}
      >
        <View style={[styles.topContainer, { backgroundColor: isDark ? '#000000' : '#ffffff' }]}>
          {/* 
            Personalized greeting header
            - Displays coach name and profile photo from Google Sign-In
            - Shows random motivational greeting message
          */}
          <GreetingRow
            name={googleUserData.user.name}
            photo={googleUserData.user.photo}
            greeting={greeting}
            isDark={isDark}
          />

          {/* 
            Time range filter component
            - Toggle between "Today" and "This Week" views
            - Shows count of filtered sessions
            - Updates filteredCards when changed
          */}
          <SessionFilters
            value={filter}
            onChange={setFilter}
            count={filteredCards.length}
            isDark={isDark}
          />

          {/* 
            Session cards list or empty state message
            - Conditionally renders based on filtered results
          */}
          {cardsForUI.length ? (
            // Display session cards grouped by date
            <SessionCardMapperByDate
              childrenProps={{
                title: 'Upcoming Sessions',
                sessionCards: cardsForUI,
                onStartTracking: startTracking, // Handler for "Start Tracking" button
                onOpenCalendar: openInCalendar, // Handler for "Open in Calendar" link
              }}
            />
          ) : (
            // Empty state: No sessions match current filter
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyTitle, { color: isDark ? '#f9fafb' : '#111827' }]}>
                No sessions found
              </Text>
              <Text style={[styles.emptyDesc, { color: isDark ? '#9ca3af' : '#4b5563' }]}>
                Create a session from the Calendar.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
