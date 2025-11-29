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
import AthleteSelector from "@/components/AthleteSelector";
import AthleteLiveData, { type LiveDataMetrics } from "@/components/AthleteLiveData";
import DataSaving from "@/components/DataSaving";
import { getDocument } from "@/firebase/firestoreFunctions";
import { NOSE_CREEK_LOOP } from "@/mock/route_loops";
import { FirebaseTeamSessionDoc } from "@/types/dbTypes";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { GoogleMaps, useLocationPermissions } from "expo-maps";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { SafeAreaView, ScrollView, Text, TouchableOpacity, View } from "react-native";

export default function Performance() {
  // === URL PARAMETERS ===
  const params = useLocalSearchParams();
  // Normalize params - useLocalSearchParams can return arrays or strings
  const sessionId = Array.isArray(params.sessionId)
    ? params.sessionId[0]
    : params.sessionId;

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

  /** Team ID from session - used to filter athletes */
  const [teamId, setTeamId] = useState<string | null>(null);
  const [loadingSession, setLoadingSession] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  /** Selected athlete ID */
  const [selectedAthleteId, setSelectedAthleteId] = useState<string | null>(null);

  /** State to control if live data fetching is paused */
  const [isFetchingPaused, setIsFetchingPaused] = useState(false);

  /**
   * Historical session data (current/latest values for display)
   */
  const [historicalData, setHistoricalData] = useState({
    heartRate: 0, // Average heart rate (bpm)
    cadence: 0, // Average cadence (rpm)
    power: 0, // Average power (watts)
    speed: 0, // Average speed (km/h)
    timeDuration: 0, // Total time in seconds
    distance: 0, // Distance in kilometers
    startTime: "--",
    endTime: "--",
    pausedTime: "--",
  });

  /**
   * Array to store all data points fetched from the database
   * Used to calculate averages when saving
   */
  const [allDataPoints, setAllDataPoints] = useState<LiveDataMetrics[]>([]);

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

  // === FETCH SESSION TO GET TEAM ID ===
  /**
   * Fetches session document to get teamId for filtering athletes
   */
  useEffect(() => {
    const fetchSession = async () => {
      if (!sessionId) {
        console.log("[Performance] No sessionId provided, skipping fetch");
        setSessionError("No session ID provided");
        return;
      }

      try {
        setLoadingSession(true);
        setSessionError(null);
        console.log("[Performance] Fetching session:", sessionId);
        const session = await getDocument<FirebaseTeamSessionDoc>(
          sessionId,
          "teamSessions"
        );

        if (!session) {
          console.warn("[Performance] Session not found:", sessionId);
          setSessionError("Session not found");
          setTeamId(null);
          return;
        }

        if (session?.teamId) {
          console.log("[Performance] Found teamId:", session.teamId);
          setTeamId(session.teamId);
          setSessionError(null);
        } else {
          console.warn("[Performance] Session has no teamId");
          setTeamId(null);
          setSessionError("Session has no team associated");
        }
      } catch (error: any) {
        console.error("[Performance] Failed to fetch session:", error);
        setSessionError(error?.message || "Failed to load session");
        setTeamId(null);
      } finally {
        setLoadingSession(false);
      }
    };

    fetchSession();
  }, [sessionId]);

  /**
   * Formats time from Date object or Timestamp to "HH:MM AM/PM" format
   */
  const formatTime = (date: Date | any | null): string => {
    if (!date) return "--";
    
    // Handle Firestore Timestamp
    if (date?.toDate) {
      return date.toDate().toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    }
    
    // Handle Date object
    if (date instanceof Date) {
      return date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    }
    
    return "--";
  };

  /**
   * Handles athlete selection from AthleteSelector
   * When athlete is selected, AthleteLiveData will fetch their live data
   */
  const handleAthleteSelect = useCallback((athleteId: string | null) => {
    setSelectedAthleteId(athleteId);
    console.log("[Performance] Selected athlete ID:", athleteId);
    
    // Reset pause state when selecting new athlete (start fetching automatically)
    setIsFetchingPaused(false);
    
    // Reset historical data when athlete changes
    setHistoricalData({
      heartRate: 0,
      cadence: 0,
      power: 0,
      speed: 0,
      timeDuration: 0,
      distance: 0,
      startTime: "--",
      endTime: "--",
      pausedTime: "--",
    });
    
    // Reset all data points when athlete changes
    setAllDataPoints([]);
  }, []);

  /**
   * Handles live data updates from AthleteLiveData component
   * Updates the grid with real-time data from Firebase
   * Also stores each data point for calculating averages
   */
  const handleLiveDataUpdate = useCallback((data: LiveDataMetrics | null) => {
    if (data) {
      console.log("[Performance] Live data received, updating grid:", data);
      
      // Store this data point for average calculation (only if not paused)
      if (!isFetchingPaused) {
        setAllDataPoints((prev) => [...prev, data]);
      }
      
      // Update historical data for grid display
      setHistoricalData({
        heartRate: data.heartRate,
        cadence: data.cadence,
        power: data.power,
        speed: data.speed,
        timeDuration: data.timeDuration,
        distance: data.distance,
        startTime: "--",
        endTime: "--",
        pausedTime: "--",
      });
    } else {
      // Reset to defaults when no data
      setHistoricalData({
        heartRate: 0,
        cadence: 0,
        power: 0,
        speed: 0,
        timeDuration: 0,
        distance: 0,
        startTime: "--",
        endTime: "--",
        pausedTime: "--",
      });
    }
  }, [isFetchingPaused]);


  /**
   * Memoized placeholder text for AthleteSelector
   */
  const athleteSelectorPlaceholder = useMemo(() => {
    return loadingSession
      ? "Loading session..."
      : teamId
        ? "Select athlete from team"
        : "Select athlete to view session";
  }, [loadingSession, teamId]);

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView 
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Map Container */}
        <View className="bg-white rounded-2xl overflow-hidden shadow-sm mb-6">
          <View className="bg-gray-100 h-64">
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

        {/* Error State */}
        {sessionError && (
          <View className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg mb-4">
            <Text className="text-base font-bold text-red-600 mb-1">
              ⚠️ Session Error
            </Text>
            <Text className="text-sm text-red-800">{sessionError}</Text>
          </View>
        )}

        {/* Stats Grid */}
        <View className="mb-4">
          <Text className="text-xl font-bold mb-4 text-gray-900">
            Session Stats
          </Text>
          
          {/* Athlete Selection Dropdown */}
          <AthleteSelector
            teamId={teamId}
            onAthleteSelect={handleAthleteSelect}
            placeholder={athleteSelectorPlaceholder}
          />

          {/* Live Data Component - Fetches and displays live data from Firebase */}
          <AthleteLiveData
            athleteId={selectedAthleteId}
            onDataUpdate={handleLiveDataUpdate}
            showLoading={false}
            containerClassName="mt-4"
            showEmptyState={false}
            paused={isFetchingPaused}
          />
        </View>
        <View className="flex-row flex-wrap justify-between mb-6">
          {/* Power & Distance */}
          <View className="w-[48%] bg-white p-4 rounded-xl mb-3 shadow-sm border border-gray-200">
            <View className="flex-row items-center mb-3">
              <View className="bg-orange-100 p-2 rounded-full mr-3">
                <Icon name="lightning-bolt" size={22} color="#f97316" />
              </View>
              <View>
                <Text className="text-xs text-gray-600">Avg Power</Text>
                <Text className="text-xl font-bold text-gray-900">
                  {historicalData.power > 0 ? (
                    <>
                      {historicalData.power} <Text className="text-sm">w</Text>
                    </>
                  ) : (
                    "--"
                  )}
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
                  {historicalData.distance > 0 ? (
                    <>
                      {historicalData.distance} <Text className="text-sm">km</Text>
                    </>
                  ) : (
                    "--"
                  )}
                </Text>
              </View>
            </View>
          </View>
          {/* Time Stats */}
          <View className="w-[48%] bg-purple-50 p-4 rounded-xl mb-3 shadow-sm border border-purple-100">
            <Text className="text-xs text-gray-600 mb-1">Elapsed Time</Text>
            <Text className="text-2xl font-bold text-gray-900 mb-3">
              {historicalData.timeDuration > 0
                ? formatTimeDuration(historicalData.timeDuration)
                : "--"}
            </Text>
            <Text className="text-xs text-gray-600 mb-1">Paused Time</Text>
            <Text className="text-xl font-bold text-gray-900">
              {historicalData.pausedTime}
            </Text>
          </View>
          {/* Start/End Time */}
          <View className="w-[48%] bg-indigo-50 p-4 rounded-xl mb-3 shadow-sm border border-indigo-100">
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
          <View className="w-[48%] bg-red-50 p-4 rounded-xl mb-3 shadow-sm border border-red-100">
            <View className="bg-red-100 p-2 rounded-full self-start mb-2">
              <Icon name="heart-pulse" size={22} color="#e53935" />
            </View>
            <Text className="text-xs text-gray-600">Avg Heart Rate</Text>
            <Text className="text-2xl font-bold text-gray-900">
              {historicalData.heartRate > 0 ? (
                <>
                  {historicalData.heartRate} <Text className="text-sm">bpm</Text>
                </>
              ) : (
                "--"
              )}
            </Text>
          </View>
          {/* Speed */}
          <View className="w-[48%] bg-green-50 p-4 rounded-xl mb-3 shadow-sm border border-green-100">
            <View className="bg-green-100 p-2 rounded-full self-start mb-2">
              <Icon name="speedometer" size={22} color="#4caf50" />
            </View>
            <Text className="text-xs text-gray-600">Avg Speed</Text>
            <Text className="text-2xl font-bold text-gray-900">
              {historicalData.speed > 0 ? (
                <>
                  {historicalData.speed.toFixed(1)}{" "}
                  <Text className="text-sm">km/h</Text>
                </>
              ) : (
                "--"
              )}
            </Text>
          </View>
          {/* Cadence */}
          <View className="w-full bg-violet-50 p-4 rounded-xl mb-3 shadow-sm border border-violet-100">
            <View className="flex-row items-center">
              <View className="bg-violet-100 p-2 rounded-full mr-3">
                <Icon name="repeat" size={22} color="#9c27b0" />
              </View>
              <View>
                <Text className="text-xs text-gray-600">Avg Cadence</Text>
                <Text className="text-2xl font-bold text-gray-900">
                  {historicalData.cadence > 0 ? (
                    <>
                      {historicalData.cadence} <Text className="text-sm">rpm</Text>
                    </>
                  ) : (
                    "--"
                  )}
                </Text>
              </View>
            </View>
          </View>
        </View>
        {/* Feedback Box - TODO: Load from Firestore session document */}
        <View className="bg-rose-50 border-l-4 border-rose-500 p-4 rounded-lg mb-6 shadow-sm">
          <Text className="text-base font-bold text-gray-900 mb-2">
            📝 Coach&apos;s feedback
          </Text>
          <Text className="text-sm text-gray-700 leading-5">
            Strong ride today! Keep cadence steady on climbs.
          </Text>
        </View>

        {/* Action Buttons */}
        <View className="flex-row gap-3 mb-8">
          {/* Pause/Resume Button */}
          <TouchableOpacity
            onPress={() => {
              setIsFetchingPaused(!isFetchingPaused);
              console.log(
                `[Performance] ${!isFetchingPaused ? "⏸️ Pausing" : "▶️ Resuming"} live data fetching`
              );
            }}
            activeOpacity={0.8}
            style={{
              backgroundColor: isFetchingPaused ? "#468189" : "#ED6C6C",
            }}
            className="h-12 w-24 rounded-xl items-center"
          >
            <Text className="text-white font-bold text-base">
              {isFetchingPaused ? "▶ Resume" : "⏸ Pause"}
            </Text>
          </TouchableOpacity>

          {/* Save Data Button */}
          <DataSaving
            athleteId={selectedAthleteId}
            sessionId={sessionId}
            dataPoints={allDataPoints}
            fallbackData={
              // Pass fallback data if there's any meaningful data (check multiple fields)
              historicalData.timeDuration > 0 ||
              historicalData.distance > 0 ||
              historicalData.heartRate > 0 ||
              historicalData.power > 0 ||
              historicalData.cadence > 0 ||
              historicalData.speed > 0
                ? {
                    heartRate: historicalData.heartRate,
                    cadence: historicalData.cadence,
                    power: historicalData.power,
                    speed: historicalData.speed,
                    timeDuration: historicalData.timeDuration,
                    distance: historicalData.distance,
                  }
                : null
            }
            onSaveSuccess={(snapshotId) => {
              console.log(`[Performance] ✅ Save successful: ${snapshotId}`);
              // You can add success notification here
            }}
            onSaveError={(error) => {
              console.error("[Performance] ❌ Save error:", error);
              // You can add error notification here
            }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
