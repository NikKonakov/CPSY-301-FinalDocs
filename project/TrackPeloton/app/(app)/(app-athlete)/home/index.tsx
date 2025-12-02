/**
 * @fileoverview Athlete Home Dashboard - Main screen for athletes
 *
 * This is the primary landing screen for athlete users, displaying upcoming training sessions
 * across all teams they belong to. Uses the useUpcomingSessionsForTeams hook for efficient
 * multi-team session querying with automatic Firestore chunking.
 *
 * Features:
 * - Personalized greeting with user name and photo
 * - Upcoming training sessions (today/this week filter)
 * - Real-time session updates via Firestore listeners (useUpcomingSessionsForTeams)
 * - Multi-team support with automatic query chunking (handles 10+ teams)
 * - BLE device connection button
 * - Session tracking activation (within 30-minute window before session start)
 * - Calendar integration for session viewing
 * - Team-colored session cards with location and coach notes
 *
 * Data Sources:
 * - Firestore: teamSessions collection (real-time via useUpcomingSessionsForTeams)
 * - Firestore: teams collection (for athlete's team memberships)
 * - Google Sign-In: User profile data (name, photo)
 * - Auth Context: Firebase authenticated user
 *
 * Hook Usage:
 * - useSession(): Get authenticated user data and team memberships
 * - useUpcomingSessionsForTeams({ teamIds }): Real-time multi-team session query
 *   - Automatically chunks team IDs for Firestore 'in' query limit (10 items)
 *   - Provides loading state and error handling
 *   - Merges and deduplicates results from multiple listeners
 *
 * Navigation:
 * - Connect Device → /connectDevice (BLE sensor pairing)
 * - Start Tracking → /performance?sessionId={id} (only within 30-min window)
 * - View in Calendar → /calendar?focusEvent={id} (focus on specific session)
 *
 * State Flow:
 * 1. Fetch athlete's team IDs from Firestore (teams collection)
 * 2. Pass team IDs to useUpcomingSessionsForTeams hook
 * 3. Hook creates chunked listeners (max 10 teams per query)
 * 4. Real-time updates merge into single sessions array
 * 5. Map sessions to SessionCardProps for UI rendering
 * 6. Apply UI filters (Today/Week) client-side
 * 7. Enable tracking button based on 30-minute window
 *
 * Performance Notes:
 * - Efficient multi-team queries via automatic chunking
 * - Real-time updates only for relevant teams
 * - Client-side filtering for responsive UI
 * - Memoized card transformations to prevent re-renders
 *
 * TODO: Add empty state with coach invitation flow
 * TODO: Implement session attendance confirmation
 * TODO: Add pull-to-refresh for manual session updates
 * TODO: Cache team IDs to reduce Firestore reads
 *
 * @module app/(app)/(app-athlete)/home
 */

import styles from "@/_utils/css";
import { isNext7Days, isToday } from "@/_utils/dateHelpers";
import { getRandomGreeting } from "@/_utils/randomGreeting";
import GreetingRow from "@/components/GreetingRow";
import { SessionCardProps } from "@/components/SessionCard";
import { SessionCardMapperByDate } from "@/components/SessionCardMapper";
import SessionFilters from "@/components/SessionFilters";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordionAthlete";
import { IS_TEST_LOGGING_ENABLED } from "@/constants/constants";
import { useSession } from "@/context/authContext";
import { useTheme } from "@/context/themeContext";
import { DB, getDocuments } from "@/firebase/firestoreFunctions";
import { useUpcomingSessionsForTeams } from "@/hooks/useTeamSessions";
import { FirebaseTeamSessionDoc } from "@/types/dbTypes";
import { TeamSession } from "@/types/sessionTypes";
import { FontAwesome6 } from "@expo/vector-icons";
import { collection, query, where } from "@react-native-firebase/firestore";
import { GoogleSignin, User } from "@react-native-google-signin/google-signin";
import * as Sentry from "@sentry/react-native";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import WeeklyGoalScreen from "@/components/weekly-goal/WeeklyGoalUi";

/**
 * mapFS - Transforms Firestore document to SessionCardProps
 *
 * Maps raw Firestore data from useUpcomingSessionsForTeams hook to the UI component prop structure.
 * Handles missing fields with safe defaults and ensures proper type conversion.
 *
 * Key Transformations:
 * - Converts Firestore Timestamp to JavaScript Date objects
 * - Provides default values for optional fields (location, coachNote)
 * - Adds metadata (eventId) for navigation and tracking
 * - Sets athlete permission level (1) and initial tracking state (false)
 *
 * @param doc - Firestore document from teamSessions collection (via useUpcomingSessionsForTeams)
 * @returns SessionCardProps with metadata for UI rendering
 *
 * @example
 * const cards = sessions.map(mapFS);
 * // Returns array of SessionCardProps ready for SessionCardMapper component
 */

function mapFS(
  doc: FirebaseTeamSessionDoc
): SessionCardProps & { meta?: { eventId?: string }; teamName?: string } {
  const start = doc?.startAt?.toDate?.() as Date | undefined;
  const end = doc?.endAt?.toDate?.() as Date | undefined;

  return {
    cardTitle: doc?.title ?? "TBD",
    time: { startTime: start ?? new Date(), endTime: end ?? new Date() },
    location: doc?.location
      ? { locationName: String(doc.location), latitude: 0, longitude: 0 }
      : { locationName: "", latitude: 0, longitude: 0 },
    coachNote: doc?.coachNote ?? "",
    timeFormat: 24,
    permissionLevel: 1,
    isTracking: false,
    teamName: doc?.teamName,
    teamColor: doc?.teamColor,
    meta: { eventId: doc?.id },
    showActions: false,
  };
}

/**
 * HomeScreen - Athlete dashboard component
 *
 * Main dashboard screen for athletes showing upcoming training sessions with real-time updates.
 * Uses useUpcomingSessionsForTeams hook for multi-team session management.
 *
 * Features:
 * - Real-time session updates via Firestore (useUpcomingSessionsForTeams)
 * - Multi-team support (automatically queries all athlete's teams)
 * - Date-based filtering (Today/This Week)
 * - 30-minute tracking window activation
 * - Quick navigation to BLE device connection
 * - Session-based navigation to performance tracking
 *
 * State Management:
 * - googleUserData: Google Sign-In profile (name, photo)
 * - userData: Firebase authenticated user data
 * - teamIds: Array of team IDs the athlete belongs to
 * - sessions: Real-time sessions from useUpcomingSessionsForTeams
 * - cards: Mapped session data for UI components
 * - filter: UI filter state (TODAY or WEEK)
 * - now: Current time updated every minute for tracking window
 *
 * Hook Usage:
 * - useSession(): Gets authenticated user data
 * - useUpcomingSessionsForTeams({ teamIds }): Fetches real-time sessions for all athlete's teams
 *
 * Navigation:
 * - Connect Device → /connectDevice (BLE pairing)
 * - Start Tracking → /performance?sessionId={id} (within 30-min window)
 * - View in Calendar → /calendar?focusEvent={id}
 *
 * @returns {JSX.Element} Athlete home dashboard
 */
export default function HomeScreen() {
  /**
   * Current user profile from Google Sign-In
   * */
  const [googleUserData] = useState<User>(
    GoogleSignin.getCurrentUser() as User
  );
  /**
   * Authentificated User Data
   */
  const { userData } = useSession();
  const uid = userData?.id;

  // Dark Mode
  const { theme } = useTheme();
  const isDark = theme === "dark";


  const [teamIds, setTeamIds] = useState<string[]>([]);
  useEffect(() => {
    const fetchData = async () => {
      if (uid) {
        const ids = async () => {
          let docs = await getDocuments(
            "teams",
            query<TeamSession>(
              collection(DB, "teams"),
              where("memberIds", "array-contains", uid)
            )
          );
          return docs.map((d) => d.id);
        };
        setTeamIds(await ids());
      } else {
        Sentry.captureMessage(
          "[ATHLETE HOME] UID is null, cannot fetch team IDs"
        );
        setTeamIds([]);
      }
    };
    fetchData();
  }, [uid]);

  const { sessions } = useUpcomingSessionsForTeams({ teamIds });

  const cards = useMemo<SessionCardProps[]>(
    () => (sessions || []).map(mapFS),
    [sessions]
  );

  /** Randomized greeting message (changes per session) */
  const [greeting] = useState<string>(getRandomGreeting("athlete"));
  if (IS_TEST_LOGGING_ENABLED) {
    console.log("[ATHLETE HOME] Greeting:", greeting);
  }

  /** UI filter: TODAY (today only) or WEEK (next 7 days) */
  const [filter, setFilter] = useState<"TODAY" | "WEEK">("WEEK");

  /** Current time for tracking window calculation (updates every minute) */
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(t);
  }, []);

  /**
   * isInTrackingWindow - Checks if session is within 30-minute activation window
   *
   * Sessions can only be tracked if they start within 30 minutes of current time
   * This prevents premature or late tracking starts
   *
   * @param start - Session start time
   * @param ref - Reference time (usually now)
   * @returns True if within 30-minute window
   */
  const isInTrackingWindow = (start: Date, ref: Date) => {
    const diffMin = Math.abs(start.getTime() - ref.getTime()) / (60 * 1000);
    return diffMin <= 30;
  };

  // UI filter (Today / This Week)
  const filteredCards = useMemo(() => {
    if (!cards?.length) return [];
    if (filter === "TODAY") {
      return cards.filter(
        (c) => c?.time?.startTime && isToday(new Date(c.time.startTime))
      );
    }
    // "WEEK"
    return cards.filter(
      (c) => c?.time?.startTime && isNext7Days(new Date(c.time.startTime))
    );
  }, [cards, filter]);

  /**
   * startTracking - Navigates to performance screen for live tracking
   *
   * Called when athlete presses "Start Tracking" on a session card
   * Only enabled if session is within 30-minute window
   *
   * @param card - Session card with metadata
   */
  const startTracking = (card: any) => {
    const start = card?.time?.startTime ? new Date(card.time.startTime) : null;
    if (!start) return;
    const eventId = card?.meta?.eventId;
    // TODO: Route to athlete performance screen instead of coach
    router.push({
      pathname: "/(app)/(app-coach)/performance",
      params: eventId ? { sessionId: eventId } : {},
    });
  };

  /**
   * openInCalendar - Opens calendar screen focused on specific session
   *
   * Navigates to calendar tab with event pre-selected
   *
   * @param card - Session card with event ID
   */
  const openInCalendar = (card: any) => {
    const eventId = card?.meta?.eventId;
    if (!eventId) return;
    router.push({
      pathname: "/calendar",
      params: { focusEventId: eventId },
    });
  };

  /**
   * cardsForUI - Enhances filtered cards with display formatting
   *
   * Adds:
   * - Date suffix to title (e.g., "Morning Ride • Jan 15")
   * - isTracking flag based on time window
   * - Metadata for navigation
   *
   * Recalculates every minute as `now` updates
   */
  const cardsForUI = useMemo(() => {
    return filteredCards.map((c) => {
      const start = c?.time?.startTime ? new Date(c.time.startTime) : null;
      const suffix = start
        ? ` • ${start.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
        : "";
      return {
        ...c,
        meta: (c as any).meta,
        teamName: (c as any).teamName,
        teamColor: (c as any).teamColor,
        cardTitle: `${c.cardTitle}${suffix}`,
        isTracking: start ? isInTrackingWindow(start, now) : false, // Enable tracking within 30 min
      };
    });
  }, [filteredCards, now]);

  /**
   * Render: Athlete home dashboard
   *
   * Layout:
   * 1. Greeting with user name
   * 2. BLE device connection button (navigate to pairing)
   * 3. Collapsible session list with filters
   *    - TODAY/WEEK toggle
   *    - Session cards grouped by date
   *    - Empty state if no sessions
   */
    return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: isDark ? "#000000" : "#ffffff" }}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        style={{ backgroundColor: isDark ? "#000000" : "#ffffff" }}
      >
        <View
          style={[
            styles.topContainer,
            { backgroundColor: isDark ? "#000000" : "#ffffff" },
          ]}
        >
          {/* Personalized greeting */}
          <GreetingRow
            name={googleUserData.user.name}
            greeting={greeting}
            isDark={isDark}
          />

          {/* Collapsible Sessions Section */}
          <Accordion type="multiple" collapsable defaultValue="sessionsFilters">
            <AccordionItem value="sessionsFilters">
              <AccordionTrigger>
                <Text
                  style={{ color: isDark ? "#f9fafb" : "#111827" }}
                  className="text-lg font-medium"
                >
                  Upcoming Sessions ({filteredCards.length})
                </Text>
              </AccordionTrigger>
              <AccordionContent>
                <View>
                  <SessionFilters
                    value={filter}
                    onChange={setFilter}
                    count={filteredCards.length}
                    showTitle={false}
                  />
                  <View style={{ height: 10 }} />
                  {cardsForUI.length > 0 ? (
                    <SessionCardMapperByDate
                      childrenProps={{
                        title: "Upcoming Sessions",
                        sessionCards: cardsForUI.map((c) => ({
                          ...c,
                          showActions: false,
                        })),
                        onStartTracking: startTracking,
                        onOpenCalendar: openInCalendar,
                      }}
                    />
                  ) : (
                    /* Empty State - No sessions found */
                    <View className="flex flex-row items-center justify-center gap-2">
                      <Text
                        style={{ color: isDark ? "#e5e7eb" : "#111827" }}
                        className="text-md text-center"
                      >
                        {filter === "TODAY"
                          ? "No sessions for Today"
                          : "No sessions in the next 7 days"}
                      </Text>
                      <FontAwesome6
                        name="beer-mug-empty"
                        size={14}
                        color={isDark ? "white" : "black"}
                      />
                    </View>
                  )}
                </View>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="bluetoothButton">
              <AccordionTrigger>
                <Text
                  style={{ color: isDark ? "#f9fafb" : "#111827" }}
                  className="text-lg font-medium"
                >
                  Bluetooth Data
                </Text>
              </AccordionTrigger>
              <AccordionContent>
                <TouchableOpacity
                  onPress={() =>
                    router.push("/(app)/(app-athlete)/connectDevice")
                  }
                  className={`p-4 rounded-lg mb-4 flex-row items-center justify-center gap-2 ${
                    isDark ? "bg-teal-600" : "bg-blue-500"
                  }`}
                >
                  <FontAwesome6 name="bluetooth" size={18} color="white" />
                  <Text className="text-white font-semibold text-base">
                    Connect Your Device
                  </Text>
                </TouchableOpacity>
              </AccordionContent>
            </AccordionItem>
<<<<<<< HEAD
            {/* Weekly Goals Section */}
            <AccordionItem value="weeklyGoal">
              <AccordionTrigger>
                <Text className="text-lg font-medium">Weekly Goals</Text>
              </AccordionTrigger>
              <AccordionContent>
                {/* Weekly Goal Component */}
                <View>
=======

            {/* Weekly Goals Section */}
            <AccordionItem value="weeklyGoal">
              <AccordionTrigger>
                <Text
                  style={{ color: isDark ? "#f9fafb" : "#111827" }}
                  className="text-lg font-medium"
                >
                  Weekly Goals
                </Text>
              </AccordionTrigger>
              <AccordionContent>
                {/* Weekly Goal Component */}
                <View
                  className={`rounded-xl p-3 ${
                    isDark ? "bg-slate-900" : "bg-white"
                  }`}
                >
>>>>>>> 9083d95c2e516371ca12223fcf8afc9366650022
                  <WeeklyGoalScreen />
                </View>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}