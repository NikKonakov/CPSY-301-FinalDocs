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
import AthleteLiveData, {
  type LiveDataMetrics,
} from "@/components/AthleteLiveData";
import { addDocument, getDocument } from "@/firebase/firestoreFunctions";
import { NOSE_CREEK_LOOP } from "@/mock/route_loops";
import { FirebaseTeamSessionDoc } from "@/types/dbTypes";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { GoogleMaps, useLocationPermissions } from "expo-maps";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "@/context/themeContext";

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

  const { theme } = useTheme();
  const isDark = theme === "dark";

  /** Map error state */
  const [mapError] = useState<string | null>(null);

  /** Team ID from session - used to filter athletes */
  const [teamId, setTeamId] = useState<string | null>(null);
  const [loadingSession, setLoadingSession] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  /** Selected athlete ID */
  const [selectedAthleteId, setSelectedAthleteId] =
    useState<string | null>(null);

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
      <View
        className={isDark ? "flex-1 bg-slate-950" : "flex-1 bg-gray-50"}
      >
      {/* Map Container */}
      <View
        className={`rounded-2xl overflow-hidden shadow-sm mb-6 ${
          isDark ? "bg-slate-900" : "bg-white"
        }`}
      >
        <View
          className={`h-64 ${
            isDark ? "bg-slate-950" : "bg-gray-100"
          }`}
        >
          {mapError ? (
            <View
              className={`flex-1 justify-center items-center p-5 ${
                isDark ? "bg-red-950" : "bg-red-50"
              }`}
            >
              <Text
                className={`text-lg font-bold mb-2 ${
                  isDark ? "text-red-200" : "text-red-600"
                }`}
              >
                ❌ Map Error
              </Text>
              <Text
                className={`text-sm text-center mb-3 ${
                  isDark ? "text-red-100" : "text-red-800"
                }`}
              >
                {mapError}
              </Text>
              <Text
                className={`text-xs text-center italic ${
                  isDark ? "text-slate-300" : "text-gray-600"
                }`}
              >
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

      {/* Stats Grid */}
      <View className="mb-4">
        <Text
          className={`text-xl font-bold mb-4 ${
            isDark ? "text-slate-50" : "text-gray-900"
          }`}
        >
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

      <ScrollView>
        <View className="flex-row flex-wrap justify-between mb-6">
          {/* Power & Distance */}
          <View
            className={`w-[48%] p-4 rounded-xl mb-3 shadow-sm border ${
              isDark
                ? "bg-slate-900 border-slate-700"
                : "bg-white border-gray-200"
            }`}
          >
            <View className="flex-row items-center mb-3">
              <View
                className={`p-2 rounded-full mr-3 ${
                  isDark ? "bg-orange-900/60" : "bg-orange-100"
                }`}
              >
                <Icon name="lightning-bolt" size={22} color="#f97316" />
              </View>
              <View>
                <Text
                  className={`text-xs ${
                    isDark ? "text-slate-300" : "text-gray-600"
                  }`}
                >
                  Avg Power
                </Text>
                <Text
                  className={`text-xl font-bold ${
                    isDark ? "text-slate-50" : "text-gray-900"
                  }`}
                >
                  {historicalData.power > 0 ? (
                    <>
                      {historicalData.power}{" "}
                      <Text
                        className={`text-sm ${
                          isDark ? "text-slate-200" : "text-gray-900"
                        }`}
                      >
                        w
                      </Text>
                    </>
                  ) : (
                    "--"
                  )}
                </Text>
              </View>
            </View>
            <View className="flex-row items-center">
              <View
                className={`p-2 rounded-full mr-3 ${
                  isDark ? "bg-blue-900/60" : "bg-blue-100"
                }`}
              >
                <Icon
                  name="map-marker-distance"
                  size={22}
                  color="#2196f3"
                />
              </View>
              <View>
                <Text
                  className={`text-xs ${
                    isDark ? "text-slate-300" : "text-gray-600"
                  }`}
                >
                  Distance
                </Text>
                <Text
                  className={`text-xl font-bold ${
                    isDark ? "text-slate-50" : "text-gray-900"
                  }`}
                >
                  {historicalData.distance > 0 ? (
                    <>
                      {historicalData.distance}{" "}
                      <Text
                        className={`text-sm ${
                          isDark ? "text-slate-200" : "text-gray-900"
                        }`}
                      >
                        km
                      </Text>
                    </>
                  ) : (
                    "--"
                  )}
                </Text>
              </View>
            </View>
          </View>
          {/* Time Stats */}
          <View
            className={`w-[48%] p-4 rounded-xl mb-3 shadow-sm border ${
              isDark
                ? "bg-purple-950 border-purple-700"
                : "bg-purple-50 border-purple-100"
            }`}
          >
            <Text
              className={`text-xs mb-1 ${
                isDark ? "text-slate-300" : "text-gray-600"
              }`}
            >
              Elapsed Time
            </Text>
            <Text
              className={`text-2xl font-bold mb-3 ${
                isDark ? "text-slate-50" : "text-gray-900"
              }`}
            >
              {historicalData.timeDuration > 0
                ? formatTimeDuration(historicalData.timeDuration)
                : "--"}
            </Text>
            <Text
              className={`text-xs mb-1 ${
                isDark ? "text-slate-300" : "text-gray-600"
              }`}
            >
              Paused Time
            </Text>
            <Text
              className={`text-xl font-bold ${
                isDark ? "text-slate-50" : "text-gray-900"
              }`}
            >
              {historicalData.pausedTime}
            </Text>
          </View>
          {/* Start/End Time */}
          <View
            className={`w-[48%] p-4 rounded-xl mb-3 shadow-sm border ${
              isDark
                ? "bg-indigo-950 border-indigo-700"
                : "bg-indigo-50 border-indigo-100"
            }`}
          >
            <Text
              className={`text-xs mb-1 ${
                isDark ? "text-slate-300" : "text-gray-600"
              }`}
            >
              Starting Time
            </Text>
            <Text
              className={`text-xl font-bold mb-3 ${
                isDark ? "text-slate-50" : "text-gray-900"
              }`}
            >
              {historicalData.startTime}
            </Text>
            <Text
              className={`text-xs mb-1 ${
                isDark ? "text-slate-300" : "text-gray-600"
              }`}
            >
              Ending Time
            </Text>
            <Text
              className={`text-xl font-bold ${
                isDark ? "text-slate-50" : "text-gray-900"
              }`}
            >
              {historicalData.endTime}
            </Text>
          </View>
          {/* Heart Rate */}
          <View
            className={`w-[48%] p-4 rounded-xl mb-3 shadow-sm border ${
              isDark
                ? "bg-red-950 border-red-700"
                : "bg-red-50 border-red-100"
            }`}
          >
            <View
              className={`p-2 rounded-full self-start mb-2 ${
                isDark ? "bg-red-900/60" : "bg-red-100"
              }`}
            >
              <Icon name="heart-pulse" size={22} color="#e53935" />
            </View>
            <Text
              className={`text-xs ${
                isDark ? "text-slate-300" : "text-gray-600"
              }`}
            >
              Avg Heart Rate
            </Text>
            <Text
              className={`text-2xl font-bold ${
                isDark ? "text-slate-50" : "text-gray-900"
              }`}
            >
              {historicalData.heartRate > 0 ? (
                <>
                  {historicalData.heartRate}{" "}
                  <Text
                    className={`text-sm ${
                      isDark ? "text-slate-200" : "text-gray-900"
                    }`}
                  >
                    bpm
                  </Text>
                </>
              ) : (
                "--"
              )}
            </Text>
          </View>
          {/* Speed */}
          <View
            className={`w-[48%] p-4 rounded-xl mb-3 shadow-sm border ${
              isDark
                ? "bg-green-950 border-green-700"
                : "bg-green-50 border-green-100"
            }`}
          >
            <View
              className={`p-2 rounded-full self-start mb-2 ${
                isDark ? "bg-green-900/60" : "bg-green-100"
              }`}
            >
              <Icon name="speedometer" size={22} color="#4caf50" />
            </View>
            <Text
              className={`text-xs ${
                isDark ? "text-slate-300" : "text-gray-600"
              }`}
            >
              Avg Speed
            </Text>
            <Text
              className={`text-2xl font-bold ${
                isDark ? "text-slate-50" : "text-gray-900"
              }`}
            >
              {historicalData.speed > 0 ? (
                <>
                  {historicalData.speed.toFixed(1)}{" "}
                  <Text
                    className={`text-sm ${
                      isDark ? "text-slate-200" : "text-gray-900"
                    }`}
                  >
                    km/h
                  </Text>
                </>
              ) : (
                "--"
              )}
            </Text>
          </View>
          {/* Cadence */}
          <View
            className={`w-full p-4 rounded-xl mb-3 shadow-sm border ${
              isDark
                ? "bg-violet-950 border-violet-700"
                : "bg-violet-50 border-violet-100"
            }`}
          >
            <View className="flex-row items-center">
              <View
                className={`p-2 rounded-full mr-3 ${
                  isDark ? "bg-violet-900/60" : "bg-violet-100"
                }`}
              >
                <Icon name="repeat" size={22} color="#9c27b0" />
              </View>
              <View>
                <Text
                  className={`text-xs ${
                    isDark ? "text-slate-300" : "text-gray-600"
                  }`}
                >
                  Avg Cadence
                </Text>
                <Text
                  className={`text-2xl font-bold ${
                    isDark ? "text-slate-50" : "text-gray-900"
                  }`}
                >
                  {historicalData.cadence > 0 ? (
                    <>
                      {historicalData.cadence}{" "}
                      <Text
                        className={`text-sm ${
                          isDark ? "text-slate-200" : "text-gray-900"
                        }`}
                      >
                        rpm
                      </Text>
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
        <View
          className={`border-l-4 p-4 rounded-lg mb-6 shadow-sm ${
            isDark
              ? "bg-rose-950 border-rose-500"
              : "bg-rose-50 border-rose-500"
          }`}
        >
          <Text
            className={`text-base font-bold mb-2 ${
              isDark ? "text-slate-50" : "text-gray-900"
            }`}
          >
            📝 Coach&apos;s feedback
          </Text>
          <Text
            className={`text-sm leading-5 ${
              isDark ? "text-slate-200" : "text-gray-700"
            }`}
          >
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
                `[Performance] ${
                  !isFetchingPaused ? "⏸️ Pausing" : "▶️ Resuming"
                } live data fetching`
              );
            }}
            className={`h-12 w-24 rounded-xl items-center justify-center ${
              isFetchingPaused
                ? "bg-green-500 active:bg-green-600"
                : "bg-red-500 active:bg-red-600"
            }`}
          >
            <Text className="text-white font-bold text-base">
              {isFetchingPaused ? "▶ Resume" : "⏸ Pause"}
            </Text>
          </TouchableOpacity>

          {/* Save Data Button */}
          <TouchableOpacity
            onPress={async () => {
              if (!selectedAthleteId) {
                console.log(
                  "[Performance] Cannot save: No athlete selected"
                );
                return;
              }

              if (
                !historicalData ||
                (historicalData.heartRate === 0 &&
                  historicalData.power === 0)
              ) {
                console.log(
                  "[Performance] Cannot save: No data to save"
                );
                return;
              }

              try {
                console.log(
                  "[Performance] 💾 Saving live data snapshot to Firebase..."
                );

                // Create a snapshot document with current metrics
                // Note: addDocument will automatically add createdAt/updatedAt timestamps
                const snapshotData: any = {
                  id: "", // Will be auto-generated by addDocument
                  athleteId: selectedAthleteId,
                  sessionId: sessionId || null,
                  metrics: {
                    heartRate: historicalData.heartRate,
                    cadence: historicalData.cadence,
                    power: historicalData.power,
                    speed: historicalData.speed,
                    timeDuration: historicalData.timeDuration,
                  },
                };

                // Save to "sessionSnapshots" collection
                // addDocument will automatically add createdAt/updatedAt as Timestamps
                const snapshotId = await addDocument(
                  snapshotData,
                  "sessionSnapshots"
                );
                console.log(
                  `[Performance] ✅ Data saved successfully with ID: ${snapshotId}`
                );

                // You might want to show a success message to the user here
              } catch (error) {
                console.error(
                  "[Performance] ❌ Error saving data:",
                  error
                );
                // You might want to show an error message to the user here
              }
            }}
            onSaveError={(error) => {
              console.error("[Performance] ❌ Save error:", error);
              // You can add error notification here
            }}
          />
        </View>
        </ScrollView>
      </View>
    );
}
