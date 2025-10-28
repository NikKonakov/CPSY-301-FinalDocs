import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DB_COLLECTION_TEAMSESSIONS, getDocuments } from "@/firebase/firestoreFunctions";
import { FirebaseReturnedDocument, FirebaseTeamSessionDoc } from "@/types/dbTypes";
import { limit, orderBy, query } from "@react-native-firebase/firestore";

type Props = {
  selectedSessionDate: string | null;
  onSelectSessionDate: (sessionId: string | null) => void;
};

export default function SessionDateDropdown({
  selectedSessionDate,
  onSelectSessionDate,
}: Props) {
  const [sessions, setSessions] = useState<(FirebaseTeamSessionDoc & FirebaseReturnedDocument)[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAllSessions();
  }, []);

  const loadAllSessions = async () => {
    setLoading(true);
    try {
      console.log("Loading all sessions from Firestore...");
      
      const sessionsQuery = query(
        DB_COLLECTION_TEAMSESSIONS,
        orderBy("startAt", "desc"),
        limit(100)
      );
      
      const allSessions = await getDocuments<FirebaseTeamSessionDoc & FirebaseReturnedDocument>(
        "teamSessions",
        sessionsQuery as any
      );
      
      console.log("Found sessions:", allSessions);
      setSessions(allSessions);
      
    } catch (error) {
      console.error("Error loading sessions:", error);
      setSessions([]);
    } finally {
      setLoading(false);
    }
  };

  const sessionOptions = sessions.map((session) => {
    const startDate = session.startAt?.toDate ? session.startAt.toDate() : new Date(session.startAt as any);
    const formattedDate = startDate.toLocaleDateString();
    const formattedTime = startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    return {
      value: session.id,
      label: `${session.title} - ${formattedDate} at ${formattedTime}`,
    };
  });

  const selectedOption = selectedSessionDate ? sessionOptions.find(opt => opt.value === selectedSessionDate) : undefined;

  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 8 }}>Session Date</Text>
      <Select
        value={selectedOption}
        onValueChange={(option: any) => onSelectSessionDate(option?.value || null)}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder={loading ? "Loading sessions..." : "Select session date"}>
            {selectedOption?.label}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {sessionOptions.length > 0 ? (
            sessionOptions.map((option) => (
              <SelectItem key={option.value} value={option.value} label={option.label}>
                {option.label}
              </SelectItem>
            ))
          ) : (
            <SelectItem value="no-sessions" label="No sessions found">
              No sessions found in database
            </SelectItem>
          )}
        </SelectContent>
      </Select>
    </View>
  );
}
