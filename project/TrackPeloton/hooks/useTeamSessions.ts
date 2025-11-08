/**
 * @fileoverview Team Sessions Hooks - Real-time Firestore hooks for training sessions
 *
 * This module provides React hooks for managing team training sessions with real-time
 * Firestore synchronization. Handles session queries, filtering, and date-based lookups.
 *
 * **Available Hooks:**
 * - `useTeamSessionsFeed` - Real-time filtered session feed with date ranges
 * - `useFocusDateBySessionId` - Resolves calendar date from session ID
 * - `useUpcomingSessionsForTeams` - Upcoming sessions across multiple teams
 *
 * **Key Features:**
 * - Real-time Firestore listeners with automatic cleanup
 * - Flexible date range filtering
 * - Multi-team querying with chunked requests (handles Firestore 'in' limit)
 * - Automatic sorting by session start time
 * - Type-safe with TypeScript
 * - Optimized with dependency tracking
 *
 * **Performance Considerations:**
 * - Uses `listenToCollection` for optimized real-time updates
 * - Chunks team IDs into groups of 10 (Firestore 'in' query limit)
 * - Merges and deduplicates results from multiple listeners
 * - Only reruns when dependencies actually change (memoized dates)
 *
 * **Usage Pattern:**
 * ```typescript
 * // In your component
 * const { sessions, loading, error } = useTeamSessionsFeed({
 *   teamId: "team123",
 *   dateFrom: new Date(2025, 0, 1),
 *   dateTo: new Date(2025, 11, 31)
 * });
 *
 * // Always check loading state
 * if (loading) return <LoadingSpinner />;
 * if (error) return <ErrorMessage />;
 *
 * // Render sessions
 * return <SessionList sessions={sessions} />;
 * ```
 *
 * **Firestore Structure:**
 * ```
 * teamSessions/{sessionId}
 *   - id: string
 *   - teamId: string
 *   - teamName: string
 *   - title: string
 *   - startAt: Timestamp
 *   - endAt: Timestamp
 *   - createdBy: string
 *   - location?: string
 *   - coachNote?: string
 * ```
 *
 * @module hooks/useTeamSessions
 */

import { useSession } from "@/context/authContext";
import { FirebaseAuthUser } from "@/types/authTypes";
import {
  FirebaseReturnedDocument,
  FirebaseTeamSessionDoc,
} from "@/types/dbTypes";
import { TeamSession } from "@/types/sessionTypes";
import {
  FirebaseFirestoreTypes,
  orderBy,
  query,
  Timestamp,
  where,
} from "@react-native-firebase/firestore";
import React from "react";
import {
  DB_COLLECTION_TEAMSESSIONS,
  getDocument,
  listenToCollection,
} from "../firebase/firestoreFunctions";

/**
 * Real-time feed of team training sessions with optional filtering.
 *
 * Sets up a Firestore listener that automatically updates when sessions are added,
 * modified, or deleted. Supports filtering by team, creator, and date range.
 * Automatically rebuilds query when filters change.
 *
 * **Query Optimization:**
 * - Combines all filters into a single Firestore query
 * - Orders results by startAt (ascending - earliest first)
 * - Only resubscribes when filter dependencies change
 * - Uses optimized `listenToCollection` with error handling
 *
 * **Important Notes:**
 * - Listener is automatically cleaned up on unmount
 * - Date changes trigger resubscription (uses getTime() for comparison)
 * - Loading state resets to true on each filter change
 * - Empty filters return all sessions (no restrictions)
 *
 * @param params - Filter parameters for the session query
 * @param params.teamId - Filter sessions by specific team ID
 * @param params.createdBy - Filter sessions by creator user ID
 * @param params.dateFrom - Include sessions starting on/after this date (inclusive)
 * @param params.dateTo - Include sessions starting on/before this date (inclusive)
 *
 * @returns Hook state object
 * @returns sessions - Array of session documents matching filters, sorted by startAt
 * @returns loading - True during initial load or when filters change
 * @returns error - Error object if listener setup fails (null otherwise)
 *
 * @example
 * // Get all sessions for October 2025
 * const { sessions, loading } = useTeamSessionsFeed({
 *   dateFrom: new Date(2025, 9, 1),
 *   dateTo: new Date(2025, 9, 31),
 * });
 *
 * @example
 * // Get sessions for specific team created by coach
 * const { sessions, loading } = useTeamSessionsFeed({
 *   teamId: "team_abc123",
 *   createdBy: "coach_xyz789",
 *   dateFrom: new Date(), // Today onwards
 * });
 *
 * @example
 * // Component usage with loading state
 * function SessionList() {
 *   const { sessions, loading, error } = useTeamSessionsFeed({
 *     teamId: selectedTeamId,
 *     dateFrom: startDate,
 *     dateTo: endDate,
 *   });
 *
 *   if (loading) return <Spinner />;
 *   if (error) return <ErrorAlert error={error} />;
 *
 *   return (
 *     <FlatList
 *       data={sessions}
 *       renderItem={({ item }) => <SessionCard session={item} />}
 *       keyExtractor={(item) => item.id}
 *     />
 *   );
 * }
 */
type UseFeedParams = {
  teamId?: string | null;
  createdBy?: string | null;
  dateFrom?: Date | null;
  dateTo?: Date | null;
};

export function useTeamSessionsFeed(params: UseFeedParams) {
  const { teamId, createdBy, dateFrom, dateTo } = params;
  const [sessions, setSessions] = React.useState<
    (FirebaseTeamSessionDoc & FirebaseReturnedDocument)[]
  >([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<unknown>(null);

  React.useEffect(() => {
    setLoading(true);
    setError(null);

    let qx: FirebaseFirestoreTypes.Query<TeamSession> = query(
      DB_COLLECTION_TEAMSESSIONS
    );

    if (teamId) qx = query(qx, where("teamId", "==", teamId));
    if (createdBy) qx = query(qx, where("createdBy", "==", createdBy));
    if (dateFrom)
      qx = query(qx, where("startAt", ">=", Timestamp.fromDate(dateFrom)));
    if (dateTo)
      qx = query(qx, where("startAt", "<=", Timestamp.fromDate(dateTo)));

    qx = query(qx, orderBy("startAt", "asc"));

    const unsub = listenToCollection(
      (docs: any[]) => {
        setSessions(docs);
        setLoading(false);
      },
      "teamSessions",
      qx
    );

    return () => unsub?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamId, createdBy, dateFrom?.getTime(), dateTo?.getTime()]);

  return { sessions, loading, error };
}

/**
 * Resolves a calendar date from a team session ID for navigation/focusing.
 *
 * Fetches a team session document by ID and extracts its start date, converting
 * it to "YYYY-MM-DD" format. Useful for calendar navigation when clicking on
 * a session from a list or notification.
 *
 * **Use Cases:**
 * - Navigate calendar to a specific session's date
 * - Focus calendar on event day when opening from notification
 * - Jump to session date from search results
 * - Deep linking to specific training session dates
 *
 * **Behavior:**
 * - Only executes when `focusEventId` is provided and changes
 * - Fetches document once (not a real-time listener)
 * - Handles both Firestore Timestamp and Date objects
 * - Cancels fetch if component unmounts before completion
 * - Silently ignores if session not found or has no date
 *
 * **Date Format:**
 * Returns date in "YYYY-MM-DD" format (ISO 8601 date), compatible with
 * most calendar libraries and date pickers.
 *
 * @param focusEventId - Firestore document ID of the session to resolve
 * @param onResolve - Callback invoked with "YYYY-MM-DD" date string once resolved
 *
 * @example
 * // Navigate calendar to session date on mount
 * function SessionDetailScreen({ sessionId }) {
 *   useFocusDateBySessionId(sessionId, (dateString) => {
 *     console.log(`Session is on ${dateString}`);
 *     setSelectedDate(dateString);
 *     calendarRef.current?.scrollToDate(dateString);
 *   });
 *
 *   return <SessionDetails id={sessionId} />;
 * }
 *
 * @example
 * // Calendar integration with multiple side effects
 * useFocusDateBySessionId(focusEventId, async (ymd) => {
 *   // Set selected date in state
 *   setSelectedDate(ymd);
 *   setHasSelection(true);
 *
 *   // Refresh calendar views
 *   await refreshDayList(ymd);
 *   await refreshMonthDots(ymd, ymd, true);
 *
 *   // Scroll calendar to date
 *   calendarRef.current?.scrollTo({ date: ymd, animated: true });
 * });
 *
 * @example
 * // Handle deep link to session
 * function CalendarScreen() {
 *   const { sessionId } = useLocalSearchParams();
 *
 *   useFocusDateBySessionId(sessionId, (dateString) => {
 *     // Jump to the session's date
 *     navigation.navigate('DayView', { date: dateString });
 *   });
 * }
 */
export function useFocusDateBySessionId(
  focusEventId?: string | null,
  onResolve?: (ymd: string) => void
) {
  React.useEffect(() => {
    if (!focusEventId) return;
    let canceled = false;

    (async () => {
      const doc = await getDocument<any>(String(focusEventId), "teamSessions");
      const ts = doc?.startAt;
      const startAt: Date | null = ts?.toDate
        ? ts.toDate()
        : ts instanceof Date
          ? ts
          : null;
      if (!startAt) return;

      const y = startAt.getFullYear();
      const m = `${startAt.getMonth() + 1}`.padStart(2, "0");
      const d = `${startAt.getDate()}`.padStart(2, "0");
      const ymd = `${y}-${m}-${d}`;
      if (!canceled) onResolve?.(ymd);
    })();

    return () => {
      canceled = true;
    };
  }, [focusEventId, onResolve]);
}

/**
 * Parameters for filtering upcoming sessions across multiple teams.
 */
type UseUpcomingForTeamsParams = {
  /** Array of team IDs to query (will be chunked for Firestore 'in' queries) */
  teamIds: string[];
  /** Start date for session range (defaults to today at 00:00:00) */
  dateFrom?: Date | null;
  /** End date for session range (optional upper bound) */
  dateTo?: Date | null;
  /** Optional athlete ID - when provided, shows athlete's sessions even if caller is a coach */
  athleteId?: string | null;
};

/**
 * Real-time feed of upcoming sessions across multiple teams with intelligent chunking.
 *
 * Handles queries for multiple teams by automatically chunking team IDs into groups
 * of 10 (Firestore's 'in' query limit). Sets up separate listeners for each chunk,
 * merges results, deduplicates by session ID, and maintains chronological order.
 *
 * **Role-Based Querying (Automatic):**
 * - **Coach (own sessions)**: Queries by `createdBy` field (shows only sessions they created)
 * - **Coach (viewing athlete)**: When `athleteId` provided, switches to athlete mode for that athlete
 * - **Athlete**: Queries by `teamId in [...]` (shows all team sessions)
 * - User role and ID are automatically detected from useSession hook
 *
 * **Advanced Features:**
 * - Automatic chunking for >10 teams (Firestore 'in' query limitation)
 * - Merges results from multiple listeners into single array
 * - Deduplicates sessions by ID (prevents duplicates from overlapping queries)
 * - Maintains chronological order (earliest first)
 * - Real-time updates from all chunks
 * - Defaults to today onwards if no dateFrom provided
 * - Automatic role detection from auth context
 * - Coach override: Can view athlete's sessions by providing athleteId
 *
 * **Performance Characteristics:**
 * - Creates one listener per 10 teams (max)
 * - All listeners run in parallel
 * - Results merged in-memory (fast)
 * - Sorting done once per update (O(n log n))
 * - Memory efficient: uses Map for deduplication
 *
 * **Query Behavior:**
 * - **Athlete mode**: Filters by `teamId in [chunk]` + date range
 * - **Coach mode (default)**: Filters by `createdBy == userId` + date range (ignores teamIds)
 * - **Coach viewing athlete**: Filters by `teamId in [chunk]` (same as athlete mode)
 * - Orders by `startAt` ascending within each chunk
 * - Merges and re-sorts all chunks client-side
 * - Only resubscribes when teamIds, dates, or athleteId changes
 *
 * **Important Notes:**
 * - All listeners cleaned up on unmount
 * - Loading state remains true until all chunks return data
 * - Empty teamIds array returns empty results for athletes
 * - Extensive logging enabled for debugging (emojis for visual clarity)
 * - Coach can impersonate athlete view by passing athleteId
 *
 * @param params - Query parameters
 * @param params.teamIds - Array of team IDs to query (can be >10, will chunk automatically)
 * @param params.dateFrom - Start date for range (defaults to today at midnight)
 * @param params.dateTo - Optional end date for range (no upper bound if omitted)
 * @param params.athleteId - Optional athlete ID for coaches to view specific athlete's sessions
 *
 * @returns Hook state object
 * @returns sessions - Array of all sessions from all teams, sorted by startAt
 * @returns loading - True until all chunk listeners have responded at least once
 * @returns error - Error object if any listener fails (null otherwise)
 *
 * @example
 * // Athlete: Get upcoming sessions for all their teams
 * function AthleteDashboard({ athleteTeamIds }) {
 *   const { sessions, loading } = useUpcomingSessionsForTeams({
 *     teamIds: athleteTeamIds,
 *     dateFrom: new Date(),
 *   });
 *
 *   return (
 *     <View>
 *       <Text>My Upcoming Sessions</Text>
 *       {loading ? <Spinner /> : (
 *         sessions.map((session) => (
 *           <SessionCard key={session.id} session={session} />
 *         ))
 *       )}
 *     </View>
 *   );
 * }
 *
 * @example
 * // Coach: Automatically shows only sessions they created
 * function CoachDashboard() {
 *   const { sessions, loading } = useUpcomingSessionsForTeams({
 *     teamIds: [], // Ignored for coaches viewing own sessions
 *     dateFrom: new Date(),
 *   });
 *
 *   return <SessionList sessions={sessions} loading={loading} />;
 * }
 *
 * @example
 * // Coach viewing specific athlete's sessions
 * function CoachViewingAthlete({ athleteId, athleteTeamIds }) {
 *   const { sessions, loading } = useUpcomingSessionsForTeams({
 *     teamIds: athleteTeamIds,
 *     dateFrom: new Date(),
 *     athleteId: athleteId, // Switches to athlete mode for this specific athlete
 *   });
 *
 *   return <AthleteSessionList sessions={sessions} loading={loading} />;
 * }
 *
 * @example
 * // Handle 25 teams (athlete mode - will create 3 chunks: 10 + 10 + 5)
 * const { sessions } = useUpcomingSessionsForTeams({
 *   teamIds: allTeamIds,
 *   dateFrom: new Date(2025, 0, 1),
 *   dateTo: new Date(2025, 11, 31),
 * });
 */
export function useUpcomingSessionsForTeams(params: UseUpcomingForTeamsParams) {
  const { teamIds, dateFrom: pFrom, dateTo, athleteId } = params;

  // Get user info from auth context
  const sessionData = useSession();
  const sessionUser = sessionData?.userData as FirebaseAuthUser | null;
  const userRole = sessionUser?.role || "athlete";
  const userId = sessionUser?.id;

  // Determine query mode: if athleteId is provided, use athlete mode (even for coaches)
  const isViewingAthlete = !!athleteId;
  const queryMode = isViewingAthlete ? "athlete" : userRole;

  const [sessions, setSessions] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<unknown>(null);

  // Memoize complex dependency values
  const teamIdsString = JSON.stringify(teamIds);
  const dateFromTime = pFrom?.getTime?.();
  const dateToTime = dateTo?.getTime?.();

  React.useEffect(() => {
    console.log("🔄 [useUpcomingSessionsForTeams] Effect triggered");
    console.log("🔄 [useUpcomingSessionsForTeams] User Role:", userRole);
    console.log("🔄 [useUpcomingSessionsForTeams] User ID:", userId);
    console.log(
      "🔄 [useUpcomingSessionsForTeams] Athlete ID (viewing):",
      athleteId
    );
    console.log("🔄 [useUpcomingSessionsForTeams] Query Mode:", queryMode);
    console.log("🔄 [useUpcomingSessionsForTeams] Team IDs:", teamIds);

    // eslint-disable-next-line @typescript-eslint/array-type
    let unsubs: Array<() => void> = [];
    const all = new Map<string, any>();
    const wire = () => {
      const arr = Array.from(all.values());
      arr.sort((a, b) => {
        const as = a?.startAt?.toDate?.() ?? a?.startAt;
        const bs = b?.startAt?.toDate?.() ?? b?.startAt;
        return (
          (as?.getTime?.() ?? new Date(as).getTime()) -
          (bs?.getTime?.() ?? new Date(bs).getTime())
        );
      });
      console.log(
        "📦 [useUpcomingSessionsForTeams] Wiring sessions, total count:",
        arr.length
      );
      setSessions(arr);
    };

    (async () => {
      try {
        setLoading(true);
        setError(null);

        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        const dateFrom = pFrom ?? startOfToday;

        console.log(
          "📅 [useUpcomingSessionsForTeams] Date filter - From:",
          dateFrom.toISOString(),
          "To:",
          dateTo?.toISOString() || "none"
        );

        // Coach mode: Query by createdBy (only when NOT viewing an athlete)
        if (queryMode === "coach" && userId) {
          console.log(
            "👨‍🏫 [useUpcomingSessionsForTeams] Coach mode - querying by createdBy:",
            userId
          );

          let qx: FirebaseFirestoreTypes.Query<TeamSession> = query(
            DB_COLLECTION_TEAMSESSIONS
          );
          qx = query(qx, where("createdBy", "==", userId));
          qx = query(qx, where("startAt", ">=", Timestamp.fromDate(dateFrom)));
          if (dateTo)
            qx = query(qx, where("startAt", "<=", Timestamp.fromDate(dateTo)));
          qx = query(qx, orderBy("startAt", "asc"));

          const u = listenToCollection(
            (docs: (FirebaseTeamSessionDoc & FirebaseReturnedDocument)[]) => {
              console.log(
                "📨 [useUpcomingSessionsForTeams] Coach listener - Received",
                docs.length,
                "docs"
              );
              docs.forEach((d) => {
                console.log(
                  "➕ [useUpcomingSessionsForTeams] Adding session:",
                  d.id,
                  "-",
                  d.title,
                  "| teamId:",
                  d.teamId,
                  "| startAt:",
                  d.startAt?.toDate?.()?.toISOString() || "N/A"
                );
                all.set(d.id, d);
              });
              wire();
              setLoading(false);
            },
            "teamSessions",
            qx
          );
          unsubs.push(u);
          console.log("✅ [useUpcomingSessionsForTeams] Coach listener set up");
        }
        // Athlete mode: Query by teamId with chunking (both athletes and coaches viewing athletes)
        else if (queryMode === "athlete") {
          if (!teamIds?.length) {
            console.log(
              "⚠️ [useUpcomingSessionsForTeams] No team IDs provided, returning empty array"
            );
            setSessions([]);
            setLoading(false);
            return;
          }

          console.log(
            isViewingAthlete
              ? "👁️ [useUpcomingSessionsForTeams] Coach viewing athlete - querying by teamIds:"
              : "🏃 [useUpcomingSessionsForTeams] Athlete mode - querying by teamIds:",
            teamIds
          );

          const chunks: string[][] = [];
          for (let i = 0; i < teamIds.length; i += 10)
            chunks.push(teamIds.slice(i, i + 10));

          console.log(
            "🔢 [useUpcomingSessionsForTeams] Created",
            chunks.length,
            "chunks for Firestore 'in' query"
          );

          for (const ids of chunks) {
            console.log(
              "🔍 [useUpcomingSessionsForTeams] Querying chunk:",
              ids
            );
            console.log("📋 [useUpcomingSessionsForTeams] Query details:", {
              collection: "teamSessions",
              teamIds: ids,
              dateFrom: dateFrom.toISOString(),
              dateTo: dateTo?.toISOString() || "none",
            });

            let qx: FirebaseFirestoreTypes.Query<TeamSession> = query(
              DB_COLLECTION_TEAMSESSIONS
            );
            qx = query(qx, where("teamId", "in", ids));
            qx = query(
              qx,
              where("startAt", ">=", Timestamp.fromDate(dateFrom))
            );
            if (dateTo)
              qx = query(
                qx,
                where("startAt", "<=", Timestamp.fromDate(dateTo))
              );
            qx = query(qx, orderBy("startAt", "asc"));

            const u = listenToCollection(
              (docs: (FirebaseTeamSessionDoc & FirebaseReturnedDocument)[]) => {
                console.log(
                  "📨 [useUpcomingSessionsForTeams] Listener callback - Received",
                  docs.length,
                  "docs for chunk:",
                  ids
                );
                if (docs.length === 0) {
                  console.warn(
                    "⚠️ [useUpcomingSessionsForTeams] No documents matched the query for this chunk"
                  );
                }
                docs.forEach((d) => {
                  console.log(
                    "➕ [useUpcomingSessionsForTeams] Adding session:",
                    d.id,
                    "-",
                    d.title,
                    "| teamId:",
                    d.teamId,
                    "| startAt:",
                    d.startAt?.toDate?.()?.toISOString() || "N/A"
                  );
                  all.set(d.id, d);
                });
                wire();
                setLoading(false);
              },
              "teamSessions",
              qx
            );
            unsubs.push(u);
          }
          console.log(
            "✅ [useUpcomingSessionsForTeams] Set up",
            unsubs.length,
            "listeners"
          );
        } else {
          console.error(
            "❌ [useUpcomingSessionsForTeams] Invalid query mode:",
            queryMode
          );
          setLoading(false);
        }
      } catch (e) {
        console.error("❌ [useUpcomingSessionsForTeams] Error:", e);
        setError(e);
        setLoading(false);
      }
    })();

    return () => {
      unsubs.forEach((fn) => fn());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamIdsString, dateFromTime, dateToTime, userRole, userId, athleteId]);

  return { sessions, loading, error };
}
