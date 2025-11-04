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
} from "../firestoreFunctions";

/**
 * Subscribes in real time to the `teamSessions` collection
 * and returns all matching session documents based on optional filters.
 *
 * It automatically rebuilds the Firestore query whenever any filter changes,
 * and cleans up the listener when the component unmounts or dependencies change.
 *
 * @param {Object} params - Optional filtering parameters.
 * @param {string|null} [params.teamId] - Restrict results to a specific team ID.
 * @param {string|null} [params.createdBy] - Restrict results to sessions created by this user.
 * @param {Date|null} [params.dateFrom] - Include sessions starting on/after this date.
 * @param {Date|null} [params.dateTo] - Include sessions starting on/before this date.
 *
 * @returns {Object} An object containing:
 *   - {Array<any>} sessions - Array of session documents.
 *   - {boolean} loading - True while data is being fetched or listener initializing.
 *   - {unknown} error - Captures any unexpected runtime error (if applicable).
 *
 * @example
 * const { sessions, loading } = useTeamSessionsFeed({
 *   teamId: "A5VdUsEc1zkxCcQ2Bzb2",
 *   createdBy: "jcnUdjt1ME90dU4PFE5Q",
 *   dateFrom: new Date(2025, 9, 1),
 *   dateTo: new Date(2025, 9, 31),
 * });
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
 * Resolves a session’s calendar date (YYYY-MM-DD)
 * from its document ID in the `teamSessions` collection.
 *
 * When `focusEventId` is provided, it fetches that document once,
 * converts its `startAt` field (Timestamp or Date) into a date string,
 * and passes it to the supplied callback (`onResolve`).
 *
 * @param {string|null} [focusEventId] - Firestore document ID to resolve.
 * @param {(ymd: string) => void} [onResolve] - Callback invoked with the
 *        computed "YYYY-MM-DD" date once the document is successfully read.
 *
 * @example
 * useFocusDateBySessionId(focusEventId, async (ymd) => {
 *   setSelectedDate(ymd);
 *   setHasSelection(true);
 *   await refreshDayList(ymd);
 *   await refreshMonthDots(ymd, ymd, true);
 * });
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

type UseUpcomingForTeamsParams = {
  teamIds: string[];
  dateFrom?: Date | null;
  dateTo?: Date | null;
};

export function useUpcomingSessionsForTeams(params: UseUpcomingForTeamsParams) {
  const { teamIds, dateFrom: pFrom, dateTo } = params;
  const [sessions, setSessions] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<unknown>(null);

  React.useEffect(() => {
    console.log("🔄 [useUpcomingSessionsForTeams] Effect triggered");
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
        if (!teamIds?.length) {
          console.log(
            "⚠️ [useUpcomingSessionsForTeams] No team IDs provided, returning empty array"
          );
          setSessions([]);
          setLoading(false);
          return;
        }

        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        const dateFrom = pFrom ?? startOfToday;

        console.log(
          "📅 [useUpcomingSessionsForTeams] Date filter - From:",
          dateFrom.toISOString(),
          "To:",
          dateTo?.toISOString() || "none"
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
          console.log("🔍 [useUpcomingSessionsForTeams] Querying chunk:", ids);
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
          qx = query(qx, where("startAt", ">=", Timestamp.fromDate(dateFrom)));
          if (dateTo)
            qx = query(qx, where("startAt", "<=", Timestamp.fromDate(dateTo)));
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
  }, [JSON.stringify(teamIds), pFrom?.getTime?.(), dateTo?.getTime?.()]);

  return { sessions, loading, error };
}
