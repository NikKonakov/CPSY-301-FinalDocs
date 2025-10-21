import type { SessionItem } from "@/types/dbTypes";
import {
  collection,
  DocumentData,
  onSnapshot,
  orderBy,
  query,
  Query,
  Timestamp,
  where,
} from "firebase/firestore";
import { useEffect, useMemo, useRef, useState } from "react";

import { db } from "@/firebase/firebaseConfig";

/** Firestore limits 10 in a single query -> split teamIds into chunks of 10 and merge results */
export function useAthleteCalendar(opts: {
  teamIds: string[];
  from: Date;
  to: Date;
}) {
  const { teamIds, from, to } = opts;
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const unsubRef = useRef<(() => void)[]>([]);

  const chunks = useMemo(() => {
    const arr: string[][] = [];
    for (let i = 0; i < teamIds.length; i += 10)
      arr.push(teamIds.slice(i, i + 10));
    return arr.length ? arr : [[]];
  }, [JSON.stringify(teamIds)]);

  useEffect(() => {
    // ensure to clean up previous listeners
    unsubRef.current.forEach((fn) => fn?.());
    unsubRef.current = [];

    if (!teamIds.length) {
      setSessions([]);
      return;
    }

    const allData = new Map<string, SessionItem>();

    const startTs = Timestamp.fromDate(from);
    const endTs = Timestamp.fromDate(to);

    chunks.forEach((ids) => {
      if (!ids.length) return;

      const q = query(
        collection(db, "sessions"),
        where("teamId", "in", ids),
        where("startAt", "<", endTs),
        where("endAt", ">", startTs),
        orderBy("startAt", "asc")
      ) as Query<DocumentData>;

      const unsub = onSnapshot(q, (snap) => {
        // only update changed / added documents
        const seen = new Set<string>();
        snap.forEach((doc) => {
          seen.add(doc.id);
          const d = doc.data() as any;
          allData.set(doc.id, {
            id: doc.id,
            teamId: d.teamId,
            title: d.title,
            startAt: d.startAt.toDate(),
            endAt: d.endAt.toDate(),
            location: d.location ?? undefined,
            coachNote: d.coachNote ?? undefined,
          });
        });
        // remove deleted documents
        for (const [id, v] of Array.from(allData.entries())) {
          if (ids.includes(v.teamId) && !seen.has(id)) allData.delete(id);
        }
        // apply sorting
        setSessions(
          Array.from(allData.values()).sort(
            (a, b) => a.startAt.getTime() - b.startAt.getTime()
          )
        );
      });

      unsubRef.current.push(unsub);
    });

    return () => {
      unsubRef.current.forEach((fn) => fn?.());
      unsubRef.current = [];
    };
  }, [JSON.stringify(chunks), from.getTime(), to.getTime()]);

  return sessions;
}
