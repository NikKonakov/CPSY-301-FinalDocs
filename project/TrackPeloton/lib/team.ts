import { collection, query, where, getDocs } from "firebase/firestore";

import { db } from "../firebase/firebaseConfig";

/** return all team IDs for the given user */
export async function getMyTeamIds(userId: string): Promise<string[]> {
  const q = query(collection(db, "teamMembers"), where("userId", "==", userId));
  const snap = await getDocs(q);
  const ids: string[] = [];
  snap.forEach((d) => {
    const data = d.data() as { teamId?: string };
    if (data.teamId) ids.push(data.teamId);
  });
  return ids;
}