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
import { fsQuery, mapDataToSessionCard } from "@/_utils/firestoreHelpers";
import { getRandomGreeting } from "@/_utils/randomGreeting";
import GreetingRow from "@/components/GreetingRow";
import { SessionCardProps } from "@/components/SessionCard";
import { SessionCardMapperByDate } from "@/components/SessionCardMapper";
import SessionFilters from "@/components/SessionFilters";
import { IS_TEST_LOGGING_ENABLED } from "@/constants/constants";
import { useSession } from "@/context/authContext";

import { DB, listenToCollection } from "@/firebase/firestoreFunctions";
import { FirebaseAuthUser } from "@/types/authTypes";
import {
  collection,
  FirebaseFirestoreTypes,
  where,
} from "@react-native-firebase/firestore";
import { GoogleSignin, User } from "@react-native-google-signin/google-signin";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { SafeAreaView, ScrollView, Text, View } from "react-native";

/**
 * Maps Firestore document to SessionCardProps
 * TODO: Move to @/_utils/firestoreMappers.ts to reduce duplication
 *
 * @param {FirebaseFirestoreTypes.QueryDocumentSnapshot} doc - Firestore document
 * @returns {SessionCardProps} Mapped session card data
 */
export function mapFS(
  doc: FirebaseFirestoreTypes.QueryDocumentSnapshot
): SessionCardProps & { meta?: { eventId?: string }; teamName?: string } {
  const d: any = doc.data();
  const start = d?.startAt?.toDate?.() as Date | undefined;
  const end = d?.endAt?.toDate?.() as Date | undefined;

  return {
    cardTitle: d?.title,
    time: {
      startTime: start ?? new Date(),
      endTime: end ?? new Date(),
    },
    location: d?.location
      ? { locationName: String(d.location), latitude: 0, longitude: 0 }
      : { locationName: "", latitude: 0, longitude: 0 },
    coachNote: d?.coachNote ?? "",
    timeFormat: 24,
    permissionLevel: 3,
    isTracking: false,
    teamName: d?.teamName,
    teamColor: d?.teamColor ?? d?.color,
    meta: { eventId: d?.eventId },
  };
}

/**
 * Coach Home Screen Component
 * Displays upcoming sessions with real-time updates
 *
 * @returns {JSX.Element} Coach home dashboard
 */
export default function HomeScreen() {
  // User data from Google Sign-In
  const [googleUserData] = useState<User>(
    GoogleSignin.getCurrentUser() as User
  );

  // Random greeting message
  const [greeting] = useState<string>(getRandomGreeting("coach"));
  if (IS_TEST_LOGGING_ENABLED) {
    console.log("[COACH HOME] Greeting:", greeting);
  }

  // Session cards state
  const [cards, setCards] = useState<SessionCardProps[]>([]);
  const [filter, setFilter] = useState<"TODAY" | "WEEK">("WEEK");

  // Firebase auth user for Firestore queries
  const sessionUser = useSession().userData as FirebaseAuthUser;
  const firebaseUid = sessionUser?.id;

  // Debug logging
  if (IS_TEST_LOGGING_ENABLED) {
    try {
      console.log("[COACH HOME] Session user data:", sessionUser);
    } catch (error) {
      console.log("[COACH HOME] Error fetching session user data:", error);
    }
  }

  // Current time state (updates every minute)
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  /**
   * Check if session start time is within tracking window (30 minutes)
   * TODO: Import from @/_utils/dateHelpers to reduce duplication
   *
   * @param {Date} start - Session start time
   * @param {Date} ref - Reference time (usually current time)
   * @returns {boolean} True if within 30-minute window
   */
  const isInTrackingWindow = (start: Date, ref: Date): boolean => {
    const diffMin = Math.abs(start.getTime() - ref.getTime()) / (60 * 1000);
    return diffMin <= 30;
  };

  /**
   * Subscribe to Firestore for real-time session updates
   * Filters sessions created by current coach and sorts by start time
   */
  useEffect(() => {
    if (!firebaseUid) return;

    // Get start of today for filtering past sessions
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    // Query sessions created by this coach
    const q = fsQuery(
      collection(DB, "teamSessions"),
      where("createdBy", "==", firebaseUid)
    );

    // Set up Firestore listener
    const unsubscribe = listenToCollection(
      (docs: any[]) => {
        const all = docs.map(mapDataToSessionCard);

        // Filter to only future/today sessions and sort by start time
        const filtered = all
          .filter((c) => {
            const start = c?.time?.startTime && new Date(c.time.startTime);
            return start && start >= startOfToday;
          })
          .sort(
            (a, b) =>
              new Date(a.time.startTime).getTime() -
              new Date(b.time.startTime).getTime()
          );

        setCards(filtered);
      },
      "teamSessions",
      q
    );

    return () => unsubscribe();
  }, [firebaseUid]);

  /**
   * Filter sessions based on selected time range (Today or This Week)
   * Uses memoization to avoid unnecessary recalculations
   */
  const filteredCards = useMemo(() => {
    if (!cards?.length) return [];

    if (filter === "TODAY") {
      // Show only today's sessions
      return cards.filter(
        (c) => c?.time?.startTime && isToday(new Date(c.time.startTime))
      );
    }

    // "WEEK" - Show sessions in the next 7 days
    return cards.filter(
      (c) => c?.time?.startTime && isNext7Days(new Date(c.time.startTime))
    );
  }, [cards, filter]);

  /**
   * Navigate to performance/tracking screen for the selected session
   * Only available when session is within tracking window (30 minutes)
   *
   * @param {any} card - Session card data
   */
  const startTracking = (card: any) => {
    const start = card?.time?.startTime ? new Date(card.time.startTime) : null;
    if (!start) return;

    const eventId = card?.meta?.eventId;
    const sessionTitle = card?.cardTitle;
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
   * Allows coach to view/edit session details
   *
   * @param {any} card - Session card data with eventId
   */
  const openInCalendar = (card: any) => {
    const eventId = card?.id ?? card?.meta?.eventId;
    if (!eventId) return;

    router.push({
      pathname: "/calendar",
      params: { focusEventId: String(eventId) },
    });
  };

  /**
   * Transform filtered cards for UI display
   * - Adds formatted date suffix to titles
   * - Determines if tracking is available (within 30-minute window)
   * - Enriches with team metadata
   */
  const cardsForUI = useMemo(() => {
    return filteredCards.map((c) => {
      const start = c?.time?.startTime ? new Date(c.time.startTime) : null;

      // Add date suffix to card title (e.g., "Morning Ride • Jan 15")
      const suffix = start
        ? ` • ${start.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
        : "";

      return {
        ...c,
        meta: (c as any).meta,
        teamName: (c as any).teamName,
        teamColor: (c as any).teamColor,
        cardTitle: `${c.cardTitle}${suffix}`,
        // Enable tracking button if within 30-minute window of start time
        isTracking: start ? isInTrackingWindow(start, now) : false,
      };
    });
  }, [filteredCards, now]);

  // === RENDER ===
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.topContainer}>
          {/* Personalized greeting with coach photo */}
          <GreetingRow
            name={googleUserData.user.name}
            photo={googleUserData.user.photo}
            greeting={greeting}
          />

          {/* Time range filter (Today / This Week) */}
          <SessionFilters
            value={filter}
            onChange={setFilter}
            count={filteredCards.length}
          />

          {/* Session cards list or empty state */}
          {cardsForUI.length ? (
            <SessionCardMapperByDate
              childrenProps={{
                title: "Upcoming Sessions",
                sessionCards: cardsForUI,
                onStartTracking: startTracking,
                onOpenCalendar: openInCalendar,
              }}
            />
          ) : (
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
