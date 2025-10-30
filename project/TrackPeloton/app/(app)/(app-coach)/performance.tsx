/**
 * @fileoverview Performance/Session History Screen - View completed session data
 *
 * Features:
 * - Display historical session performance metrics
 * - Route visualization on Google Maps
 * - Performance statistics (power, heart rate, cadence, speed, distance, time)
 * - Formatted time duration and session details
 *
 * Current State: Uses MOCK DATA
 * TODO: Integrate with Firestore to fetch real session data using sessionId parameter
 * TODO: Load actual route coordinates from session document
 * TODO: Add loading and error states for data fetching
 * TODO: Display actual athlete performance data instead of hardcoded values
 *
 * Mock Data Location: @/mock/route_loops (NOSE_CREEK_LOOP)
 *
 * @param {string} [sessionId] - URL parameter for specific session (currently unused)
 */

import { formatTimeDuration } from "@/_utils/bleDataParsers";
import { NOSE_CREEK_LOOP } from "@/mock/route_loops";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { GoogleMaps, useLocationPermissions } from "expo-maps";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";

export default function Performance() {
  // === URL PARAMETERS ===
  const params = useLocalSearchParams();
  /** Session ID from route params - TODO: Use to fetch from Firestore */
  const sessionId = params.sessionId as string | undefined;

  // === STATE ===
  /** Current date for display */
  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  /** Location permissions (currently unused - TODO: Remove if not needed) */
  const [_status, _requestPermission] = useLocationPermissions();

  /** Map error state */
  const [mapError] = useState<string | null>(null);

  /**
   * MOCK HISTORICAL DATA - TODO: Replace with Firestore query
   * Should fetch from teamSessions collection using sessionId
   */
  const [historicalData] = useState({
    heartRate: 138, // Average heart rate (bpm)
    cadence: 85, // Average cadence (rpm)
    power: 189, // Average power (watts)
    speed: 14, // Average speed (km/h)
    timeDuration: 5040, // Total time in seconds
    distance: 6, // Distance in kilometers
    startTime: "08:05 AM",
    endTime: "09:19 AM",
    pausedTime: "10m",
  });

  // === MAP SETUP ===
  /**
   * Calculate midpoint of route for initial map camera position
   * TODO: Replace with actual session route data from Firestore
   */
  const midIndex = Math.floor((NOSE_CREEK_LOOP.length / 5) * 3.5);
  const midPoint = NOSE_CREEK_LOOP[midIndex];

  /** Initial map region centered on route midpoint */
  const initialRegion = {
    latitude: midPoint?.latitude || 51.0447, // Default: Calgary coordinates
    longitude: midPoint?.longitude || -114.0719,
    latitudeDelta: 0.05, // Zoom level
    longitudeDelta: 0.05,
  };

  return (
    <ScrollView className="flex-1 bg-gradient-to-b from-slate-50 to-white px-4 pt-10">
      <View className="mb-6">
        <Text className="text-3xl font-bold text-gray-900 mb-1">
          Session Performance
        </Text>
        <Text className="text-sm text-gray-500">{currentDate}</Text>
      </View>

      {/* Map Container with Shadow */}
      <View className="mb-6 rounded-2xl overflow-hidden shadow-lg bg-white">
        <View style={{ height: 400 }} className="bg-gray-100">
          {mapError ? (
            <View className="flex-1 justify-center items-center p-5 bg-red-50">
              <Text className="text-lg font-bold text-red-600 mb-2">
                ❌ Map Error
              </Text>
              <Text className="text-sm text-red-800 text-center mb-3">
                {mapError}
              </Text>
              <Text className="text-xs text-gray-600 text-center italic">
                Check: 1) API key is valid, 2) SHA1 fingerprint is added, 3)
                Maps SDK is enabled
              </Text>
            </View>
          ) : (
            <GoogleMaps.View
              style={{ flex: 1, width: "100%", height: "100%" }}
              cameraPosition={{
                coordinates: {
                  latitude: initialRegion.latitude,
                  longitude: initialRegion.longitude,
                },
                zoom: 14,
              }}
            />
          )}
        </View>
      </View>

      {/* Stats Grid */}
      <View className="flex-row flex-wrap justify-between mb-6">
        {/* Power & Distance */}
        <View className="w-[48%] bg-gradient-to-br from-orange-50 to-white p-4 rounded-xl mb-3 shadow-md border border-orange-100">
          <View className="flex-row items-center mb-3">
            <View className="bg-orange-100 p-2 rounded-full mr-3">
              <Icon name="lightning-bolt" size={22} color="#f97316" />
            </View>
            <View>
              <Text className="text-xs text-gray-600">Avg Power</Text>
              <Text className="text-xl font-bold text-gray-900">
                {historicalData.power} <Text className="text-sm">w</Text>
              </Text>
            </View>
          </View>
          <View className="flex-row items-center">
            <View className="bg-blue-100 p-2 rounded-full mr-3">
              <Icon name="map-marker-distance" size={22} color="#2196f3" />
            </View>
            <View>
              <Text className="text-xs text-gray-600">Distance</Text>
              <Text className="text-xl font-bold text-gray-900">
                {historicalData.distance} <Text className="text-sm">km</Text>
              </Text>
            </View>
          </View>
        </View>

        {/* Time Stats */}
        <View className="w-[48%] bg-gradient-to-br from-purple-50 to-white p-4 rounded-xl mb-3 shadow-md border border-purple-100">
          <Text className="text-xs text-gray-600 mb-1">Elapsed Time</Text>
          <Text className="text-2xl font-bold text-gray-900 mb-3">
            {formatTimeDuration(historicalData.timeDuration)}
          </Text>
          <Text className="text-xs text-gray-600 mb-1">Paused Time</Text>
          <Text className="text-xl font-bold text-gray-900">
            {historicalData.pausedTime}
          </Text>
        </View>

        {/* Start/End Time */}
        <View className="w-[48%] bg-gradient-to-br from-indigo-50 to-white p-4 rounded-xl mb-3 shadow-md border border-indigo-100">
          <Text className="text-xs text-gray-600 mb-1">Starting Time</Text>
          <Text className="text-xl font-bold text-gray-900 mb-3">
            {historicalData.startTime}
          </Text>
          <Text className="text-xs text-gray-600 mb-1">Ending Time</Text>
          <Text className="text-xl font-bold text-gray-900">
            {historicalData.endTime}
          </Text>
        </View>

        {/* Heart Rate */}
        <View className="w-[48%] bg-gradient-to-br from-red-50 to-white p-4 rounded-xl mb-3 shadow-md border border-red-100">
          <View className="bg-red-100 p-2 rounded-full self-start mb-2">
            <Icon name="heart-pulse" size={22} color="#e53935" />
          </View>
          <Text className="text-xs text-gray-600">Avg Heart Rate</Text>
          <Text className="text-2xl font-bold text-gray-900">
            {historicalData.heartRate} <Text className="text-sm">bpm</Text>
          </Text>
        </View>

        {/* Speed */}
        <View className="w-[48%] bg-gradient-to-br from-green-50 to-white p-4 rounded-xl mb-3 shadow-md border border-green-100">
          <View className="bg-green-100 p-2 rounded-full self-start mb-2">
            <Icon name="speedometer" size={22} color="#4caf50" />
          </View>
          <Text className="text-xs text-gray-600">Avg Speed</Text>
          <Text className="text-2xl font-bold text-gray-900">
            {historicalData.speed.toFixed(1)}{" "}
            <Text className="text-sm">km/h</Text>
          </Text>
        </View>

        {/* Cadence */}
        <View className="w-full bg-gradient-to-br from-violet-50 to-white p-4 rounded-xl mb-3 shadow-md border border-violet-100">
          <View className="flex-row items-center">
            <View className="bg-violet-100 p-2 rounded-full mr-3">
              <Icon name="repeat" size={22} color="#9c27b0" />
            </View>
            <View>
              <Text className="text-xs text-gray-600">Avg Cadence</Text>
              <Text className="text-2xl font-bold text-gray-900">
                {historicalData.cadence} <Text className="text-sm">rpm</Text>
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Feedback Box - TODO: Load from Firestore session document */}
      <View className="bg-gradient-to-r from-rose-50 to-pink-50 border-l-4 border-rose-500 p-4 rounded-lg mb-8 shadow-sm">
        <Text className="text-base font-bold text-gray-900 mb-2">
          📝 Coach&apos;s feedback
        </Text>
        <Text className="text-sm text-gray-700 leading-5">
          Strong ride today! Keep cadence steady on climbs.
        </Text>
      </View>
    </ScrollView>
  );
}
