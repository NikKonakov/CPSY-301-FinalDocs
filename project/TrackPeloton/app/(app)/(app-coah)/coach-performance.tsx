import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, Dimensions, ActivityIndicator } from "react-native";
import { Picker } from "@react-native-picker/picker";
import { WebView } from "react-native-webview";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { noseCreekLoop } from "@/routes/nose_creek_loop_polyline";
import { getDocuments } from "@/firebase/firestoreFunctions";
import { FirebaseAthleteUser } from "@/types/auth";
import { Team } from "@/types/teams";

export default function CoachPerformance() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [athletes, setAthletes] = useState<FirebaseAthleteUser[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [selectedAthleteId, setSelectedAthleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const teamData = await getDocuments<Team>("teams");
        const athleteData = await getDocuments<FirebaseAthleteUser>("users");

        const filtered = athleteData.filter(
          (a) => a.role?.toLowerCase() === "athlete"
        );

        setTeams(teamData);
        setAthletes(filtered);

        if (teamData.length) setSelectedTeamId(teamData[0].id);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const teamAthletes = useMemo(
    () => athletes.filter((a) => a.teamId === selectedTeamId),
    [athletes, selectedTeamId]
  );

  const selectedAthlete =
    teamAthletes.find((a) => a.id === selectedAthleteId) || teamAthletes[0];

  const mockStats = {
    power: 189,
    distance: 6,
    heartRate: 138,
    speed: 14,
    cadence: 85,
    feedback: "Strong ride today! Keep cadence steady on climbs.",
  };

  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const midIndex = Math.floor((noseCreekLoop.length / 5) * 3.5);
  const midPoint = noseCreekLoop[midIndex];
  const routeCoords = JSON.stringify(
    noseCreekLoop.map((p) => [p.latitude, p.longitude])
  );

   const leafletHTML = `
  <!DOCTYPE html>
  <html>
    <head>
      <meta name="viewport" content="initial-scale=1, maximum-scale=1">
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
      <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
      <style>
        html, body, #map { height: 100%; margin: 0; padding: 0; }
        .leaflet-container { background: #fff; }
      </style>
    </head>
    <body>
      <div id="map"></div>
      <script>
        const map = L.map('map').setView([${midPoint.latitude}, ${midPoint.longitude}], 14);

        const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

        const tileUrl = isDark
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';

        L.tileLayer(tileUrl, {
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);


        const route = ${routeCoords};

        // Draw the polyline (the route)
        const polyline = L.polyline(route, { color: '#e10531', weight: 3 }).addTo(map);
        map.fitBounds(polyline.getBounds());

        // Add marker at the starting point
        const startPoint = route[0];
        
        const startIcon = L.icon({
        iconUrl: "https://cdn-icons-png.flaticon.com/512/149/149059.png", // small red map pin
        iconSize: [20, 20], // smaller size
        iconAnchor: [12, 20], // anchor point (bottom center)
        popupAnchor: [-3, -20], // popup above the pin
        });

        L.marker(startPoint, {icon: startIcon})
          .addTo(map)
          .bindPopup('🏁 Start Point')
          .openPopup() // maybe remove this one
      </script>
    </body>
  </html>
`;

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" />
        <Text className="text-gray-500 mt-2">Loading data...</Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-white px-4 mt-12">
      <Text className="text-2xl font-bold mb-1 text-gray-900">
        Team Performance
      </Text>
      <Text className="text-sm text-gray-500 mb-4">{currentDate}</Text>

      {/* Team Picker */}
      <View className="bg-gray-100 rounded-xl px-3 py-2 mb-3 shadow-sm">
        <Text className="text-gray-700 font-semibold mb-1">Select Team</Text>
        <View className="bg-white rounded-lg border border-gray-300 overflow-hidden">
          <Picker
            selectedValue={selectedTeamId}
            onValueChange={(value) => {
              setSelectedTeamId(value);
              setSelectedAthleteId(null);
            }}
            dropdownIconColor="#333"
          >
            {teams.map((team) => (
              <Picker.Item key={team.id} label={team.name} value={team.id} />
            ))}
          </Picker>
        </View>
      </View>

      {/* Athlete Picker */}
      <View className="bg-gray-100 rounded-xl px-3 py-2 mb-4 shadow-sm">
        <Text className="text-gray-700 font-semibold mb-1">Select Athlete</Text>
        <View className="bg-white rounded-lg border border-gray-300 overflow-hidden">
          {teamAthletes.length ? (
            <Picker
              selectedValue={selectedAthlete?.id}
              onValueChange={(value) => setSelectedAthleteId(value)}
              dropdownIconColor="#333"
            >
              {teamAthletes.map((ath) => (
                <Picker.Item
                  key={ath.id}
                  label={ath.name || "Unnamed"}
                  value={ath.id}
                />
              ))}
            </Picker>
          ) : (
            <Text className="text-gray-500 px-2 py-3">
              No athletes in this team
            </Text>
          )}
        </View>
      </View>

      {/* Map (Leaflet via WebView) */}
      <View
        className="rounded-xl overflow-hidden mb-5 self-center"
        style={{
          width: Dimensions.get("window").width - 32,
          height: Dimensions.get("window").height * 0.35,
        }}
      >
        <WebView
          originWhitelist={["*"]}
          source={{ html: leafletHTML }}
          style={{ flex: 1, borderRadius: 12 }}
          javaScriptEnabled
          domStorageEnabled
        />
      </View>

      {/* Stats */}
      <View className="flex-row flex-wrap justify-between mb-6">
        <StatCard icon="lightning-bolt" color="#ff9800" label="Avg Power" value={`${mockStats.power} w`} />
        <StatCard icon="map-marker-distance" color="#2196f3" label="Distance" value={`${mockStats.distance} km`} />
        <StatCard icon="heart-pulse" color="#e53935" label="Avg HR" value={`${mockStats.heartRate} bpm`} />
        <StatCard icon="speedometer" color="#4caf50" label="Avg Speed" value={`${mockStats.speed} km/h`} />
        <StatCard icon="repeat" color="#9c27b0" label="Cadence" value={`${mockStats.cadence} rpm`} />
      </View>

      {/* Feedback */}
      <View className="bg-red-50 border-l-4 border-red-500 p-3 rounded-md mb-10">
        <Text className="font-bold mb-1 text-gray-900">📝 Coach’s feedback</Text>
        <Text className="text-gray-700">{mockStats.feedback}</Text>
      </View>
    </ScrollView>
  );
}

function StatCard({ icon, color, label, value }: any) {
  return (
    <View className="w-[48%] bg-gray-50 p-3 rounded-lg mb-3 shadow-sm">
      <View className="flex-row items-center mb-1">
        <Icon name={icon} size={22} color={color} />
        <Text className="ml-2 text-gray-600 text-sm">{label}</Text>
      </View>
      <Text className="text-lg font-semibold text-gray-900">{value}</Text>
    </View>
  );
}
