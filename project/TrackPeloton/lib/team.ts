import { DB } from "@/firebase/firestoreFunctions";
import { collection, getDocs, query, where } from "firebase/firestore";

//TODO: Delete this file

/** return all team IDs for the given user */
export async function getMyTeamIds(userId: string): Promise<string[]> {
  const q = query(collection(DB, "teamMembers"), where("userId", "==", userId));
  const snap = await getDocs(q);
  const ids: string[] = [];
  snap.forEach((d) => {
    const data = d.data() as { teamId?: string };
    if (data.teamId) ids.push(data.teamId);
  });
  return ids;
}
