import { getDocuments } from "@/firebase/firestoreFunctions";

//TODO: Delete this file

/** return all team IDs for the given user */
export async function getMyTeamIds(userId: string): Promise<string[]> {
  const listOfTeams = await getDocuments("teams");
  return listOfTeams.map((team) => team.id);
}
