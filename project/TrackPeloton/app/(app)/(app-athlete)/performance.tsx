import React from "react";
import { Dimensions, ScrollView, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { noseCreekLoop } from "@/routes/nose_creek_loop_polyline";

export default function Performance() {
  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const midIndex = Math.floor((noseCreekLoop.length / 5) * 3.5);
  const midPoint = noseCreekLoop[midIndex];

  // Convert your route array to a JS array for Leaflet
  const routeCoords = JSON.stringify(
    noseCreekLoop.map((p) => [p.latitude, p.longitude])
  );

  // Leaflet HTML that renders inside WebView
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

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <Text style={styles.title}>My Performance</Text>
      <Text style={styles.date}>{currentDate}</Text>

      <View style={styles.mapContainer}>
        <WebView
          originWhitelist={["*"]}
          source={{ html: leafletHTML }}
          style={{ flex: 1, borderRadius: 12 }}
          javaScriptEnabled
          domStorageEnabled
        />
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statItemTall}>
          <View style={styles.row}>
            <Icon name="lightning-bolt" size={22} color="#ff9800" style={styles.icon} />
            <View>
              <Text style={styles.statLabel}>Avg Power</Text>
              <Text style={styles.statValue}>189 w</Text>
            </View>
          </View>
          <View style={[styles.row, { marginTop: 10 }]}>
            <Icon name="map-marker-distance" size={22} color="#2196f3" style={styles.icon} />
            <View>
              <Text style={styles.statLabel}>Distance</Text>
              <Text style={styles.statValue}>6 km</Text>
            </View>
          </View>
        </View>

        <View style={styles.statItemTall}>
          <Text style={styles.statLabel}>Elapsed Time</Text>
          <Text style={styles.statValue}>1h 24m</Text>
          <Text style={[styles.statLabel, { marginTop: 6 }]}>Paused Time</Text>
          <Text style={styles.statValue}>10m</Text>
        </View>

        <View style={styles.statItemTall}>
          <Text style={styles.statLabel}>Starting Time</Text>
          <Text style={styles.statValue}>08:05 AM</Text>
          <Text style={[styles.statLabel, { marginTop: 6 }]}>Ending Time</Text>
          <Text style={styles.statValue}>09:19 AM</Text>
        </View>

        <View style={styles.statItem}>
          <Icon name="heart-pulse" size={22} color="#e53935" style={styles.icon} />
          <Text style={styles.statLabel}>Avg Heart Rate</Text>
          <Text style={styles.statValue}>138 bpm</Text>
        </View>

        <View style={styles.statItem}>
          <Icon name="speedometer" size={22} color="#4caf50" style={styles.icon} />
          <Text style={styles.statLabel}>Avg Speed</Text>
          <Text style={styles.statValue}>14 km/h</Text>
        </View>

        <View style={styles.statItem}>
          <Icon name="repeat" size={22} color="#9c27b0" style={styles.icon} />
          <Text style={styles.statLabel}>Avg Cadence</Text>
          <Text style={styles.statValue}>85 rpm</Text>
        </View>
      </View>

      <View style={styles.feedbackBox}>
        <Text style={styles.feedbackTitle}>📝 Coach’s feedback</Text>
        <Text style={styles.feedbackText}>
          Strong ride today! Keep cadence steady on climbs.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 16, marginTop: 40 },
  title: { fontSize: 22, fontWeight: "bold", marginBottom: 4 },
  date: { fontSize: 14, color: "#777", marginBottom: 16 },
  mapContainer: {
    width: Dimensions.get("window").width - 32,
    height: Dimensions.get("window").height * 0.35,
    marginBottom: 16,
    borderRadius: 12,
    overflow: "hidden",
    alignSelf: "center",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  statItem: {
    width: "48%",
    backgroundColor: "#f8f8f8",
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    alignItems: "flex-start",
  },
  statItemTall: {
    width: "48%",
    backgroundColor: "#f8f8f8",
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    minHeight: 100,
    justifyContent: "center",
  },
  statLabel: { fontSize: 13, color: "#555" },
  statValue: { fontSize: 16, fontWeight: "bold", marginTop: 4 },
  feedbackBox: {
    backgroundColor: "#fff4f4",
    borderLeftWidth: 4,
    borderLeftColor: "#d9534f",
    padding: 12,
    borderRadius: 6,
    marginBottom: 32,
  },
  feedbackTitle: { fontWeight: "bold", marginBottom: 4 },
  feedbackText: { color: "#333" },
  row: { flexDirection: "row", alignItems: "center" },
  icon: { marginRight: 8 },
});
