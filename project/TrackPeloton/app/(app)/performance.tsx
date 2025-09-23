import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { GoogleMaps } from "expo-maps";
import React, { useMemo } from "react";
import { Dimensions, ScrollView, StyleSheet, Text, View } from "react-native";

export default function Performance() {
  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  //mockdata
  const mockRoute = useMemo(
    () => [
      { latitude: 50.9782, longitude: -114.1185 },
      { latitude: 50.9765, longitude: -114.124 },
      { latitude: 50.973, longitude: -114.128 },
      { latitude: 50.969, longitude: -114.1315 },
      { latitude: 50.9635, longitude: -114.129 },
      { latitude: 50.958, longitude: -114.122 },
      { latitude: 50.954, longitude: -114.113 },
      { latitude: 50.955, longitude: -114.104 },
      { latitude: 50.96, longitude: -114.097 },
      { latitude: 50.966, longitude: -114.095 },
      { latitude: 50.972, longitude: -114.0975 },
      { latitude: 50.976, longitude: -114.108 },
      { latitude: 50.9782, longitude: -114.1185 },
    ],
    []
  );

  // const mapRef = useRef<MapView>(null);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <Text style={styles.title}>My Performance</Text>
      <Text style={styles.date}>{currentDate}</Text>

      <View style={styles.mapContainer}>
        <GoogleMaps.View style={{ flex: 1 }} />
        {/* <MapView
          ref={mapRef}
          style={styles.map}
          provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
          initialRegion={{
            latitude: mockRoute[0].latitude,
            longitude: mockRoute[0].longitude,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          }}
          scrollEnabled={false}
          zoomEnabled={false}
          rotateEnabled={false}
          pitchEnabled={false}
          onMapReady={() => {
            mapRef.current?.fitToCoordinates(mockRoute, {
              edgePadding: { top: 40, right: 40, bottom: 40, left: 40 },
              animated: true,
            });
          }}
          >
          <Polyline coordinates={mockRoute} strokeColor="#FF4D4D" strokeWidth={5} />
          <Marker coordinate={mockRoute[0]} title="Start" pinColor="green" />
          <Marker
            coordinate={mockRoute[mockRoute.length - 1]}
            title="End"
            pinColor="red"
          />
        </MapView> */}
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statItemTall}>
          <View style={styles.row}>
            <Icon
              name="lightning-bolt"
              size={22}
              color="#ff9800"
              style={styles.icon}
            />
            <View>
              <Text style={styles.statLabel}>Avg Power</Text>
              <Text style={styles.statValue}>198 w</Text>
            </View>
          </View>
          <View style={[styles.row, { marginTop: 10 }]}>
            <Icon
              name="map-marker-distance"
              size={22}
              color="#2196f3"
              style={styles.icon}
            />
            <View>
              <Text style={styles.statLabel}>Distance</Text>
              <Text style={styles.statValue}>42.1 km</Text>
            </View>
          </View>
        </View>

        <View style={styles.statItemTall}>
          <Text style={styles.statLabel}>Elapsed Time</Text>
          <Text style={styles.statValue}>1h 44m</Text>
          <Text style={[styles.statLabel, { marginTop: 6 }]}>Paused Time</Text>
          <Text style={styles.statValue}>13m</Text>
        </View>

        <View style={styles.statItemTall}>
          <Text style={styles.statLabel}>Starting Time</Text>
          <Text style={styles.statValue}>08:05 AM</Text>
          <Text style={[styles.statLabel, { marginTop: 6 }]}>Ending Time</Text>
          <Text style={styles.statValue}>09:49 AM</Text>
        </View>

        <View style={styles.statItem}>
          <Icon
            name="heart-pulse"
            size={22}
            color="#e53935"
            style={styles.icon}
          />
          <Text style={styles.statLabel}>Avg Heart Rate</Text>
          <Text style={styles.statValue}>138 bpm</Text>
        </View>

        <View style={styles.statItem}>
          <Icon
            name="speedometer"
            size={22}
            color="#4caf50"
            style={styles.icon}
          />
          <Text style={styles.statLabel}>Avg Speed</Text>
          <Text style={styles.statValue}>27.6 km/h</Text>
        </View>

        <View style={styles.statItem}>
          <Icon name="repeat" size={22} color="#9c27b0" style={styles.icon} />
          <Text style={styles.statLabel}>Avg Cadence</Text>
          <Text style={styles.statValue}>85 rpm</Text>
        </View>
      </View>

      {/* Feedback */}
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
  map: { flex: 1 },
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
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  icon: {
    marginRight: 8,
  },
});
