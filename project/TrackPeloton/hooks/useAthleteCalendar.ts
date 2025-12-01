import { DB } from '@/firebase/firestoreFunctions';
import type { SessionItem } from '@/types/dbTypes';
import {
  collection,
  FirebaseFirestoreTypes,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  where,
} from '@react-native-firebase/firestore';
import { useEffect, useMemo, useState } from 'react';

/**
 * Fetches and manages athlete training sessions from Firestore with real-time updates.
 * Handles Firestore's 10-item "in" query limit by chunking team IDs.
 *
 * @param opts - Configuration with teamIds, from date, and to date
 * @returns Array of sessions sorted by start date
 *
 * @example
 * ```tsx
 * const sessions = useAthleteCalendar({
 *   teamIds: ['team1', 'team2'],
 *   from: new Date('2025-10-01'),
 *   to: new Date('2025-10-31')
 * });
 * ```
 */
export function useAthleteCalendar(opts: {
  teamIds: string[];
  from: Date;
  to: Date;
}) {
  const { teamIds, from, to } = opts;
  const [sessions, setSessions] = useState<SessionItem[]>([]);

  // Create stable string representation for dependency tracking
  const teamIdsKey = useMemo(() => teamIds.join(','), [teamIds]);
  const fromKey = useMemo(() => from.getTime(), [from]);
  const toKey = useMemo(() => to.getTime(), [to]);

  // Chunk team IDs into groups of 10 for Firestore "in" query limit
  const chunks = useMemo(() => {
    if (!teamIds.length) return [];
    const result: string[][] = [];
    for (let i = 0; i < teamIds.length; i += 10) {
      result.push(teamIds.slice(i, i + 10));
    }
    return result;
  }, [teamIdsKey]);

  // Memoize timestamps to avoid recreation
  const startTs = useMemo(() => Timestamp.fromDate(from), [fromKey]);
  const endTs = useMemo(() => Timestamp.fromDate(to), [toKey]);

  useEffect(() => {
    if (!chunks.length) {
      setSessions([]);
      return;
    }

    const sessionMap = new Map<string, SessionItem>();
    const unsubscribers: (() => void)[] = [];

    const updateSessions = () => {
      setSessions(
        Array.from(sessionMap.values()).sort(
          (a, b) => a.startAt.getTime() - b.startAt.getTime()
        )
      );
    };

    chunks.forEach((teamChunk) => {
      const q = query(
        collection(DB, 'teamSessions'),
        where('teamId', 'in', teamChunk),
        where('startAt', '<', endTs),
        where('endAt', '>', startTs),
        orderBy('startAt', 'asc')
      );

      const unsub = onSnapshot(q, (snapshot) => {
        snapshot
          .docChanges()
          .forEach((change: FirebaseFirestoreTypes.DocumentChange) => {
            const { doc } = change;
            const data = doc.data();

            if (change.type === 'removed') {
              sessionMap.delete(doc.id);
            } else {
              sessionMap.set(doc.id, {
                id: doc.id,
                teamId: data.teamId,
                title: data.title,
                startAt: data.startAt.toDate(),
                endAt: data.endAt.toDate(),
                location: data.location,
                coachNote: data.coachNote,
              });
            }
          });
        updateSessions();
      });

      unsubscribers.push(unsub);
    });

    return () => unsubscribers.forEach((unsub) => unsub());
  }, [chunks, startTs, endTs]);

  return sessions;
}
