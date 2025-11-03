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
import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";

type Props = {
  selectedSessionDate: string | null;
  onSelectSessionDate: (sessionId: string | null) => void;
  selectedAthlete?: string | null; // Add athlete filter
};

export default function SessionDateDropdown({
  selectedSessionDate,
  onSelectSessionDate,
  selectedAthlete,
}: Props) {
  const [sessions, setSessions] = useState<(FirebaseTeamSessionDoc & FirebaseReturnedDocument)[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSessions();
  }, [selectedAthlete]); // Reload when athlete changes

  const loadSessions = async () => {
    setLoading(true);
    try {
      console.log("Loading sessions from Firestore...", { selectedAthlete });
      
      let sessionsQuery;
      if (selectedAthlete) {
        // If an athlete is selected, filter sessions for their team(s)
        // Note: You might need to first get the athlete's team(s) and then filter sessions
        sessionsQuery = query(
          DB_COLLECTION_TEAMSESSIONS,
          orderBy("startAt", "desc"),
          limit(100)
        );
      } else {
        // Load all sessions if no athlete is selected
        sessionsQuery = query(
          DB_COLLECTION_TEAMSESSIONS,
          orderBy("startAt", "desc"),
          limit(100)
        );
      }
      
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
    <View className="flex-1">
      <Text className="text-sm font-medium text-gray-700 mb-2">Session Date</Text>
      <Select
        value={selectedOption}
        onValueChange={(option) => onSelectSessionDate(option?.value || null)}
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
