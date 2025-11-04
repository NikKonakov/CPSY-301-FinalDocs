/**
 * @fileoverview Athlete Home Dashboard - Main screen for athletes
 *
 * Features:
 * - Personalized greeting with user name
 * - Upcoming training sessions (today/this week filter)
 * - BLE device connection button
 * - Session tracking activation (within 30-minute window)
 * - Calendar integration for session viewing
 * - Real-time updates via Firestore listeners
 *
 * Data Sources:
 * - Firestore: teamSessions collection (real-time)
 * - Google Sign-In: User profile data
 *
 * Navigation:
 * - Connect Device → BLE pairing screen
 * - Start Tracking → Performance screen with session ID
 * - View in Calendar → Calendar screen with focused event
 *
 * TODO: Filter sessions by athlete's team membership
 * TODO: Add empty state with coach invitation
 * TODO: Implement session attendance confirmation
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
import { getTeamsForMember } from "@/firebase/firestoreFunctions";
import { useUpcomingSessionsForTeams } from "@/firebase/hooks/useTeamSessions";
import { FontAwesome6 } from "@expo/vector-icons";
import { FirebaseFirestoreTypes } from "@react-native-firebase/firestore";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { User } from "@sentry/react-native";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

/**
 * mapFS - Transforms Firestore document to SessionCardProps
 *
 * Maps raw Firestore data to the UI component prop structure
 * Handles missing fields with safe defaults
 *
 * TODO: Use this function when listenToCollection returns raw docs instead of pre-mapped data
 * Currently unused because listenToCollection handles mapping internally
 *
 * @param doc - Firestore document snapshot from teamSessions collection
 * @returns Session card props with metadata
 */

function mapFS(
  doc: FirebaseFirestoreTypes.QueryDocumentSnapshot
): SessionCardProps & { meta?: { eventId?: string }; teamName?: string } {
  const d: any = doc.data();
  const start = d?.startAt?.toDate?.() as Date | undefined;
  const end = d?.endAt?.toDate?.() as Date | undefined;

  return {
    cardTitle: d?.title ?? "TBD",
    time: { startTime: start ?? new Date(), endTime: end ?? new Date() },
    location: d?.location
      ? { locationName: String(d.location), latitude: 0, longitude: 0 }
      : { locationName: "", latitude: 0, longitude: 0 },
    coachNote: d?.coachNote ?? "",
    timeFormat: 24,
    permissionLevel: 1,
    isTracking: false,
    teamName: d?.teamName,
    teamColor: d?.teamColor ?? d?.color,
    meta: { eventId: d?.id },
    showActions: false,
  };
}

/**
 * HomeScreen - Athlete dashboard component
 *
 * State:
 * - userData: Current user profile from Google Sign-In
 * - greeting: Randomized welcome message
 * - cards: All upcoming sessions from Firestore
 * - filter: UI filter (TODAY or WEEK)
 * - now: Current time for tracking window calculation
 */
export default function HomeScreen() {
  // TODO: Implement sign-out functionality in UI

  /** Current user profile from Google Sign-In */
  const [userData] = useState<User>(GoogleSignin.getCurrentUser() as User);

  const uid = userData?.id;

  const [teamIds, setTeamIds] = useState<string[]>([]);
  useEffect(() => {
    (async () => {
      if (!uid) {
        console.warn("❌ [ATHLETE HOME] No user ID found for current user");
        return;
      }
      console.log("🔍 [ATHLETE HOME] Fetching teams for user:", uid);
      const teams = await getTeamsForMember(uid as string);
      console.log("✅ [ATHLETE HOME] Teams found:", teams.length);
      console.log(
        "📋 [ATHLETE HOME] Team details:",
        JSON.stringify(teams, null, 2)
      );
      const ids = teams.map((t) => t.id);
      console.log("🆔 [ATHLETE HOME] Team IDs to query:", ids);
      setTeamIds(ids);

      // Diagnostic check: Query teamSessions collection directly
      console.log(
        "🔍 [ATHLETE HOME] === DIAGNOSTIC: Checking teamSessions collection ==="
      );
      try {
        const firestore = await import("@react-native-firebase/firestore").then(
          (m) => m.default
        );
        const snapshot = await firestore()
          .collection("teamSessions")
          .limit(5)
          .get();
        console.log(
          "📊 [ATHLETE HOME] teamSessions collection total docs (limited to 5):",
          snapshot.size
        );

        if (snapshot.size > 0) {
          snapshot.forEach((doc) => {
            const data = doc.data();
            console.log("📄 [ATHLETE HOME] Sample teamSession doc:", {
              id: doc.id,
              teamId: data.teamId,
              title: data.title,
              startAt: data.startAt?.toDate?.()?.toISOString() || "N/A",
              teamName: data.teamName,
            });
          });
        } else {
          console.warn("⚠️ [ATHLETE HOME] teamSessions collection is EMPTY!");
        }
      } catch (diagError) {
        console.error("❌ [ATHLETE HOME] Diagnostic error:", diagError);
      }
      console.log("🔍 [ATHLETE HOME] === END DIAGNOSTIC ===");
    })();
  }, [uid]);

  const { sessions, loading, error } = useUpcomingSessionsForTeams({ teamIds });

  // Debug logging for sessions
  useEffect(() => {
    console.log(
      "📊 [ATHLETE HOME] Hook state - Loading:",
      loading,
      "Error:",
      error
    );
    console.log("📊 [ATHLETE HOME] Team IDs being used:", teamIds);
    console.log("📊 [ATHLETE HOME] Sessions received:", sessions?.length || 0);
    if (sessions?.length) {
      console.log(
        "📋 [ATHLETE HOME] Session details:",
        JSON.stringify(sessions, null, 2)
      );
    } else {
      console.log("⚠️ [ATHLETE HOME] No sessions returned from hook");
    }
  }, [teamIds, sessions, loading, error]);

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
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.topContainer}>
          {/* Personalized greeting */}
          <GreetingRow name={userData.user.name} greeting={greeting} />
          {/* Collapsible Sessions Section */}
          <Accordion type="multiple">
            <AccordionItem value="sessionsFilters">
              <AccordionTrigger>
                <Text className="text-lg font-medium">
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
                      <Text className="text-md text-slate-900 text-center">
                        {filter === "TODAY"
                          ? "No sessions for Today"
                          : "No sessions in the next 7 days"}
                      </Text>
                      <FontAwesome6
                        name="beer-mug-empty"
                        size={14}
                        color="black"
                      />
                    </View>
                  )}
                </View>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="bluetoothButton">
              <AccordionTrigger>
                <Text className="text-lg font-medium">Bluetooth Data</Text>
              </AccordionTrigger>
              <AccordionContent>
                <TouchableOpacity
                  onPress={() =>
                    router.push("/(app)/(app-athlete)/connectDevice")
                  }
                  className="bg-blue-500 p-4 rounded-lg mb-4 flex-row items-center justify-center gap-2"
                >
                  <FontAwesome6 name="bluetooth" size={18} color="white" />
                  <Text className="text-white font-semibold text-base">
                    Connect Your Device
                  </Text>
                </TouchableOpacity>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
