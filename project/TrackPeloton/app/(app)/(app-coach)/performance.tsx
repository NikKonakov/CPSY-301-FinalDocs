import AthleteDropdown from "@/components/AthleteDropdown";
import BottomActionRow from "@/components/BottomActionRow";
import MapPanel from "@/components/MapPanel";
import PerformanceGraph from "@/components/PerformanceGraph";
import PerformanceMetrics from "@/components/PerformanceMetrics";
import SessionDateDropdown from "@/components/SessionDateDropdown";
import { getAthletesLite } from "@/firebase/firestoreFunctions";
import { AthleteListItem } from "@/types/athleteTypes";
import React, { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";

export default function Performance() {
  const [athletes, setAthletes] = useState<AthleteListItem[]>([]);
  const [selectedAthlete, setSelectedAthlete] = useState<string | null>(null);
  const [selectedSessionDate, setSelectedSessionDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAthletes();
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
    <ScrollView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
      {/* Header */}
      <View style={{ paddingHorizontal: 16, paddingTop: 48, paddingBottom: 16, backgroundColor: 'white' }}>
        <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#111827', marginBottom: 4 }}>Performance Overview</Text>
        <Text style={{ fontSize: 14, color: '#4b5563', marginBottom: 16 }}>
          {selectedAthlete && selectedSessionDate ? "John Doe • Today" : "Coach"}
        </Text>
        
        {/* Dropdowns Row */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <AthleteDropdown
            athletes={athletes}
            selectedAthlete={selectedAthlete}
            onSelectAthlete={setSelectedAthlete}
            loading={loading}
          />
          <SessionDateDropdown
            selectedSessionDate={selectedSessionDate}
            onSelectSessionDate={setSelectedSessionDate}
          />
        </View>
      </View>

      {/* Content */}
      <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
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
        <BottomActionRow />
      </View>
    </ScrollView>
  );
}