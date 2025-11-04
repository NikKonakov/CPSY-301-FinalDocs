import AthleteDropdown from "@/components/AthleteDropdown";
import BottomActionRow from "@/components/BottomActionRow";
import MapPanel from "@/components/MapPanel";
import PerformanceGraph from "@/components/PerformanceGraph";
import PerformanceMetrics from "@/components/PerformanceMetrics";
import SessionDateDropdown from "@/components/SessionDateDropdown";
import { DB_COLLECTION_TEAMSESSIONS, getAthletesLite, getDocuments } from "@/firebase/firestoreFunctions";
import { AthleteListItem } from "@/types/athleteTypes";
import { FirebaseReturnedDocument, FirebaseTeamSessionDoc } from "@/types/dbTypes";
import { limit, orderBy, query } from "@react-native-firebase/firestore";
import React, { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";

export default function Performance() {
  const [athletes, setAthletes] = useState<AthleteListItem[]>([]);
  const [sessions, setSessions] = useState<(FirebaseTeamSessionDoc & FirebaseReturnedDocument)[]>([]);
  const [selectedAthlete, setSelectedAthlete] = useState<string | null>(null);
  const [selectedSessionDate, setSelectedSessionDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAthletes();
    loadSessions();
  }, []);

  const loadAthletes = async () => {
    try {
      const athleteData = await getAthletesLite();
      setAthletes(athleteData);
    } catch (error) {
      console.error("Error loading athletes:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadSessions = async () => {
    try {
      const sessionsQuery = query(
        DB_COLLECTION_TEAMSESSIONS,
        orderBy("startAt", "desc"),
        limit(100)
      );
      
      const allSessions = await getDocuments<FirebaseTeamSessionDoc & FirebaseReturnedDocument>(
        "teamSessions",
        sessionsQuery as any
      );
      
      setSessions(allSessions);
    } catch (error) {
      console.error("Error loading sessions:", error);
    }
  };

  // Get selected athlete name for display
  const selectedAthleteData = athletes.find(a => a.id === selectedAthlete);
  const athleteName = selectedAthleteData?.name || selectedAthleteData?.displayName || "Select Athlete";

  // Get selected session name for display
  const selectedSessionData = sessions.find(s => s.id === selectedSessionDate);
  const sessionName = selectedSessionData ? 
    `${selectedSessionData.title} - ${selectedSessionData.startAt?.toDate?.()?.toLocaleDateString() || "Date Unknown"}` : 
    "Select Session";

  // Mock map data - replace with actual data from selected session
  const mapRegion = {
    latitude: 51.0447,
    longitude: -114.0719,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  };

  const mapMarkers = [
    { id: "1", name: "Start", latitude: 51.0447, longitude: -114.0719 },
    { id: "2", name: "End", latitude: 51.0500, longitude: -114.0650 },
  ];

  return (
    <ScrollView className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="px-4 pt-12 pb-4 bg-white">
        <Text className="text-2xl font-bold text-gray-900 mb-1">Performance Overview</Text>
        <Text className="text-sm text-gray-600 mb-4">
          {selectedAthlete && selectedSessionDate ? `${athleteName} • Session Selected` : "Coach Performance Dashboard"}
        </Text>
        
        {/* Dropdowns Row */}
        <View className="flex-row justify-between gap-3">
          <AthleteDropdown
            athletes={athletes}
            selectedAthlete={selectedAthlete}
            onSelectAthlete={setSelectedAthlete}
            loading={loading}
          />
          <SessionDateDropdown
            selectedSessionDate={selectedSessionDate}
            onSelectSessionDate={setSelectedSessionDate}
            selectedAthlete={selectedAthlete}
          />
        </View>
      </View>

      {/* Content */}
      <View className="px-4 pt-4">
        {/* Map */}
        <MapPanel region={mapRegion} markers={mapMarkers} />

        {/* Metrics */}
        <PerformanceMetrics 
          selectedAthlete={selectedAthlete}
          selectedSessionDate={selectedSessionDate}
        />

        {/* Graph Area */}
        <PerformanceGraph 
          selectedAthlete={selectedAthlete}
          selectedSessionDate={selectedSessionDate}
        />

        {/* Bottom Action Row */}
        <BottomActionRow 
          selectedAthlete={selectedAthlete}
          selectedSessionDate={selectedSessionDate}
          coachId="coach123" // You would get this from your auth context
          performanceData={{}} // Pass actual performance data here
          athleteName={selectedAthlete ? athleteName : undefined}
          sessionName={selectedSessionDate ? sessionName : undefined}
        />
      </View>
    </ScrollView>
  );
}