/**
 * @file Coach Home Dashboard
 * @description Main dashboard for coaches showing upcoming training sessions
 *
 * Features:
 * - Real-time session updates via Firestore listeners
 * - Date-based filtering (Today/This Week)
 * - Session tracking activation within 30-minute window
 * - Quick navigation to calendar and performance pages
 * - Personalized greeting with user photo
 *
 * Data Flow:
 * 1. Subscribe to Firestore "teamSessions" collection
 * 2. Filter sessions created by current coach
 * 3. Sort by start time (earliest first)
 * 4. Apply UI filters (Today/Week)
 * 5. Enable tracking for sessions within 30-minute window
 *
 * @module app/(app)/(app-coach)/home
 */

import styles from "@/_utils/css";
import { isNext7Days, isToday } from "@/_utils/dateHelpers";
import { getRandomGreeting } from "@/_utils/randomGreeting";
import GreetingRow from "@/components/GreetingRow";
import { SessionCardProps } from "@/components/SessionCard";
import { SessionCardMapperByDate } from "@/components/SessionCardMapper";
import SessionFilters from "@/components/SessionFilters";
import { IS_TEST_LOGGING_ENABLED } from "@/constants/constants";
import { useSession } from "@/context/authContext";
import { useTeamSessionsFeed } from "@/hooks/useTeamSessions";
import { GoogleSignin, User } from "@react-native-google-signin/google-signin";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { SafeAreaView, ScrollView, Text, View } from "react-native";

/**
 * Maps Firestore document to SessionCardProps
 * Transforms raw Firestore session data into a structured format for UI consumption
 *
 * TODO: Move to @/_utils/firestoreMappers.ts to reduce duplication
 *
 * @param doc - Firestore document containing session data
 *
 * @returns Mapped session card data with:
 *   - cardTitle: Session name/title
 *   - time: Start and end timestamps converted to Date objects
 *   - location: Location name with default lat/lng placeholders
 *   - coachNote: Optional notes from the coach
 *   - timeFormat: 24-hour format (hardcoded)
 *   - permissionLevel: Access level (3 = coach)
 *   - isTracking: Initial tracking state (false)
 *   - teamName: Associated team name
 *   - teamColor: Team color code (fallback to generic color field)
 *   - meta: Contains eventId for navigation and identification
 *
 * @example
 * const sessionCard = mapFS(firestoreDoc);
 * // Returns: { cardTitle: "Morning Ride", time: { startTime: Date, endTime: Date }, ... }
 */
export function mapFS(
  doc: any
): SessionCardProps & { meta?: { eventId?: string }; teamName?: string } {
  const d: any = doc;
  // Convert Firestore Timestamps to JavaScript Date objects
  const start = d?.startAt?.toDate?.() as Date | undefined;
  const end = d?.endAt?.toDate?.() as Date | undefined;

  return {
    cardTitle: d?.title ?? "Untitled Session",
    time: {
      startTime: start ?? new Date(), // Fallback to current time if missing
      endTime: end ?? new Date(),
    },
    location: d?.location
      ? { locationName: String(d.location), latitude: 0, longitude: 0 }
      : { locationName: "", latitude: 0, longitude: 0 }, // TODO: Add actual lat/lng from Firestore
    coachNote: d?.coachNote ?? "",
    timeFormat: 24, // 24-hour time format
    permissionLevel: 3, // Coach permission level
    isTracking: false, // Initial state, will be computed based on time window
    teamName: d?.teamName,
    teamColor: d?.teamColor ?? d?.color, // Fallback to generic color field
    meta: { eventId: d?.id ?? d?.eventId }, // Preserve eventId for navigation
  };
}

/**
 * Coach Home Screen Component
 * Main dashboard for coaches to view and manage upcoming training sessions
 *
 * Features:
 * - Real-time session list updates via Firestore listeners
 * - Time-based filtering (Today/This Week)
 * - Quick-access tracking button (enabled 30 minutes before session start)
 * - Navigation to calendar for detailed session management
 * - Personalized greeting with coach photo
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
  // === STATE INITIALIZATION ===

  // User data from Google Sign-In for display purposes (name, photo)
  const [googleUserData] = useState<User>(
    GoogleSignin.getCurrentUser() as User
  );

  // Random greeting message (e.g., "Good morning, coach!")
  const [greeting] = useState<string>(getRandomGreeting("coach"));
  if (IS_TEST_LOGGING_ENABLED) {
    console.log("[COACH HOME] Greeting:", greeting);
  }

  // Time range filter: determines which sessions to display
  const [filter, setFilter] = useState<"TODAY" | "WEEK">("WEEK");

  // Firebase authenticated user for Firestore queries and filtering
  const { userData: sessionUser } = useSession();

  // === DEBUG LOGGING ===
  if (IS_TEST_LOGGING_ENABLED) {
    try {
      console.log("[COACH HOME] Session user data:", sessionUser);
    } catch (error) {
      console.log("[COACH HOME] Error fetching session user data:", error);
    }
  }

  // Fetch sessions created by this coach using the hook
  const { sessions } = useTeamSessionsFeed({
    createdBy: sessionUser?.id ?? null,
  });

  // Transform Firestore documents to SessionCardProps
  const cards = useMemo<SessionCardProps[]>(
    () => (sessions || []).map(mapFS),
    [sessions]
  );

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
    if (!cards?.length) return [];

    if (filter === "TODAY") {
      // Show only today's sessions (12:00 AM - 11:59 PM today)
      return cards.filter(
        (c) => c?.time?.startTime && isToday(new Date(c.time.startTime))
      );
    }

    // "WEEK" filter - Show sessions in the next 7 days (including today)
    return cards.filter(
      (c) => c?.time?.startTime && isNext7Days(new Date(c.time.startTime))
    );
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
  const startTracking = (card: any) => {
    const start = card?.time?.startTime ? new Date(card.time.startTime) : null;
    if (!start) return; // Guard: Require valid start time

    const eventId = card?.meta?.eventId;
    // sessionTitle available for future use (e.g., analytics, logging)
    // const sessionTitle = card?.cardTitle;

    // Navigate to performance/tracking screen with session ID
    router.push({
      pathname: "/live-tracking",
      params: { 
        ...(eventId ? { eventId } : {}),
        ...(sessionTitle ? { sessionTitle } : {})
      },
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
  const openInCalendar = (card: any) => {
    const eventId = card?.id ?? card?.meta?.eventId;
    if (!eventId) return; // Guard: Require valid event ID

    // Navigate to calendar with pre-selected session
    router.push({
      pathname: "/calendar",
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
        ? ` • ${start.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
        : "";

      return {
        ...c, // Preserve all existing card properties
        meta: (c as any).meta, // Event ID for navigation
        teamName: (c as any).teamName, // Team name for display
        teamColor: (c as any).teamColor, // Team color for visual styling
        cardTitle: `${c.cardTitle}${suffix}`, // Enhanced title with date
        // Enable "Start Tracking" button if within 30-minute window of start time
        isTracking: start ? isInTrackingWindow(start, now) : false,
      };
    });
  }, [filteredCards, now]);

  // === RENDER ===
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.topContainer}>
          {/* 
            Personalized greeting header
            - Displays coach name and profile photo from Google Sign-In
            - Shows random motivational greeting message
          */}
          <GreetingRow
            name={googleUserData.user.name}
            photo={googleUserData.user.photo}
            greeting={greeting}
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
          />

          {/* 
            Session cards list or empty state message
            - Conditionally renders based on filtered results
          */}
          {cardsForUI.length ? (
            // Display session cards grouped by date
            <SessionCardMapperByDate
              childrenProps={{
                title: "Upcoming Sessions",
                sessionCards: cardsForUI,
                onStartTracking: startTracking, // Handler for "Start Tracking" button
                onOpenCalendar: openInCalendar, // Handler for "Open in Calendar" link
              }}
            />
          ) : (
            // Empty state: No sessions match current filter
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No sessions found</Text>
              <Text style={styles.emptyDesc}>
                Create a session from the Calendar.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
