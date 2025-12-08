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
import DataSaving from "@/components/DataSaving";
import { getDocument } from "@/firebase/firestoreFunctions";
import { NOSE_CREEK_LOOP } from "@/mock/route_loops";
import { FirebaseTeamSessionDoc } from "@/types/dbTypes";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { GoogleMaps, useLocationPermissions } from "expo-maps";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "@/context/themeContext";
import { Timestamp } from "@react-native-firebase/firestore";

export default function Performance() {
  // === URL PARAMETERS ===
  const params = useLocalSearchParams();
  // Normalize params - useLocalSearchParams can return arrays or strings
  const sessionId = Array.isArray(params.sessionId) ? params.sessionId[0] : params.sessionId;

  // === STATE ===
  const { theme } = useTheme();
  const isDark = theme === 'dark';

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
    startTime: '--',
    endTime: '--',
    pausedTime: '--',
  });

  /**
   * Array to store all data points fetched from the database
   * Used to calculate averages when saving
   */
  const [allDataPoints, setAllDataPoints] = useState<LiveDataMetrics[]>([]);

  // === MAP SETUP ===
  /**
   * Calculate midpoint of route for initial map camera position
   * Uses a point 70% through the route for better visual framing
   * Falls back to Calgary coordinates if route data is unavailable
   * 
   * TODO: Replace with actual session route data from Firestore
   */
  const midIndex: number = Math.floor((NOSE_CREEK_LOOP.length / 5) * 3.5);
  const midPoint = NOSE_CREEK_LOOP[midIndex];

  /** 
   * Initial map region centered on route midpoint 
   * Defaults to Calgary coordinates if route point is undefined
   */
  const initialRegion = {
    latitude: midPoint?.latitude ?? 51.0447, // Default: Calgary coordinates
    longitude: midPoint?.longitude ?? -114.0719,
    latitudeDelta: 0.05, // Zoom level - smaller = more zoomed in
    longitudeDelta: 0.05,
  };

  // === FETCH SESSION TO GET TEAM ID ===
  /**
   * Fetches session document from Firestore to get teamId for athlete filtering
   * 
   * This effect runs on mount and whenever sessionId changes.
   * The teamId is used by AthleteSelector to filter athletes belonging to the session's team.
   * 
   * Error handling:
   * - No sessionId: Sets error state and skips fetch
   * - Session not found: Sets error and clears teamId
   * - Session has no teamId: Sets error for missing team association
   * - Network/Firebase errors: Catches and sets appropriate error message
   * 
   * @see {FirebaseTeamSessionDoc} for session document structure
   */
  useEffect(() => {
    /**
     * Async function to fetch session data from Firestore
     * Separated from useEffect to allow async/await syntax
     * 
     * @async
     * @returns Promise<void>
     */
    const fetchSession = async (): Promise<void> => {
      if (!sessionId) {
        console.log("[Performance] No sessionId provided, skipping fetch");
        setSessionError("No session ID provided");
        return;
      }

      try {
        setLoadingSession(true);
        setSessionError(null);
        console.log("[Performance] Fetching session:", sessionId);
        
        const session: FirebaseTeamSessionDoc | null = await getDocument<FirebaseTeamSessionDoc>(
          sessionId,
          "teamSessions"
        );

        if (!session) {
          console.warn("[Performance] Session not found:", sessionId);
          setSessionError("Session not found");
          setTeamId(null);
          return;
        }

        if (session.teamId) {
          console.log('[Performance] Found teamId:', session.teamId);
          setTeamId(session.teamId);
          setSessionError(null);
        } else {
          console.warn('[Performance] Session has no teamId');
          setTeamId(null);
          setSessionError("Session has no team associated");
        }
      } catch (error: unknown) {
        console.error("[Performance] Failed to fetch session:", error);
        const errorMessage: string = error instanceof Error ? error.message : "Failed to load session";
        setSessionError(errorMessage);
        setTeamId(null);
      } finally {
        setLoadingSession(false);
      }
    };

    fetchSession();
  }, [sessionId]);

  /**
   * Handles athlete selection from AthleteSelector component
   * 
   * When a new athlete is selected:
   * 1. Updates the selected athlete ID state
   * 2. Automatically resumes data fetching (unpause)
   * 3. Resets all historical data to default values
   * 4. Clears the accumulated data points array
   * 
   * This ensures clean slate when switching between athletes.
   * AthleteLiveData component will automatically start fetching data for the new athlete.
   * 
   * @param athleteId - The ID of the selected athlete, or null if deselected
   * @callback
   */
  const handleAthleteSelect = useCallback((athleteId: string | null): void => {
    setSelectedAthleteId(athleteId);
    console.log('[Performance] Selected athlete ID:', athleteId);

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
      startTime: '--',
      endTime: '--',
      pausedTime: '--',
    });
    
    // Reset all data points when athlete changes
    setAllDataPoints([]);
  }, []);

  /**
   * Handles live data updates from AthleteLiveData component
   * 
   * This callback is invoked whenever new data is fetched from Firebase.
   * It performs two main functions:
   * 
   * 1. **Data Accumulation**: Stores each data point in allDataPoints array for average calculation
   *    - Only accumulates when NOT paused (prevents storing stale data)
   *    - Used later by DataSaving component to calculate averages
   * 
   * 2. **UI Updates**: Updates historicalData state to display current metrics
   *    - Updates performance cards with latest values
   *    - Shows real-time changes as athlete exercises
   * 
   * When data is null (e.g., no athlete selected), resets all values to defaults.
   * 
   * @param data - Latest metrics from Firebase, or null if unavailable
   * @callback
   * @see {LiveDataMetrics} for data structure
   * @see {AthleteLiveData} component that calls this callback
   */
  const handleLiveDataUpdate = useCallback((data: LiveDataMetrics | null): void => {
    if (data) {
      console.log('[Performance] Live data received, updating grid:', data);

      // Store this data point for average calculation (only if not paused)
      if (!isFetchingPaused) {
        setAllDataPoints((prev: LiveDataMetrics[]): LiveDataMetrics[] => {
          console.log(`[Performance] Storing data point ${prev.length + 1}:`, data);
          return [...prev, data];
        });
      }

      // Update historical data for grid display
      setHistoricalData({
        heartRate: data.heartRate,
        cadence: data.cadence,
        power: data.power,
        speed: data.speed,
        timeDuration: data.timeDuration,
        distance: data.distance,
        startTime: '--',
        endTime: '--',
        pausedTime: '--',
      });
    } else {
      // Reset to defaults when no data (e.g., no athlete selected)
      setHistoricalData({
        heartRate: 0,
        cadence: 0,
        power: 0,
        speed: 0,
        timeDuration: 0,
        distance: 0,
        startTime: '--',
        endTime: '--',
        pausedTime: '--',
      });
    }
  }, [isFetchingPaused]);


  /**
   * Memoized placeholder text for AthleteSelector dropdown
   * 
   * Shows contextual message based on loading and teamId state:
   * - "Loading session..." when fetching session data
   * - "Select athlete from team" when team is loaded
   * - "Select athlete to view session" when no team (general case)
   * 
   * Memoized to prevent unnecessary re-renders of AthleteSelector
   * 
   * @returns Contextual placeholder string
   */
  const athleteSelectorPlaceholder = useMemo((): string => {
    return loadingSession
      ? 'Loading session...'
      : teamId
        ? 'Select athlete from team'
        : 'Select athlete to view session';
  }, [loadingSession, teamId]);

  return (
    <View
      className={isDark ? "flex-1 bg-slate-950" : "flex-1 bg-gray-50"}
    >
      {/* Map Container */}
      <View
        className={`mb-6 overflow-hidden rounded-2xl shadow-sm ${
          isDark ? 'bg-slate-900' : 'bg-white'
        }`}
      >
        <View className={`h-64 ${isDark ? 'bg-slate-950' : 'bg-gray-100'}`}>
          {mapError ? (
            <View
              className={`flex-1 items-center justify-center p-5 ${
                isDark ? 'bg-red-950' : 'bg-red-50'
              }`}
            >
              <Text
                className={`mb-2 text-lg font-bold ${isDark ? 'text-red-200' : 'text-red-600'}`}
              >
                ❌ Map Error
              </Text>
              <Text
                className={`mb-3 text-center text-sm ${isDark ? 'text-red-100' : 'text-red-800'}`}
              >
                {mapError}
              </Text>
              <Text
                className={`text-center text-xs italic ${
                  isDark ? 'text-slate-300' : 'text-gray-600'
                }`}
              >
                Check: 1) API key is valid, 2) SHA1 fingerprint is added, 3) Maps SDK is enabled
              </Text>
            </View>
          ) : (
            <GoogleMaps.View
              style={{ flex: 1, width: '100%', height: '100%' }}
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
      <View className="mb-4">
        <Text className={`mb-4 text-xl font-bold ${isDark ? 'text-slate-50' : 'text-gray-900'}`}>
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

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row flex-wrap justify-between mb-6">
          {/* Power & Distance */}
          <View
            className={`mb-3 w-[48%] rounded-xl border p-4 shadow-sm ${
              isDark ? 'border-slate-700 bg-slate-900' : 'border-gray-200 bg-white'
            }`}
          >
            <View className="mb-3 flex-row items-center">
              <View
                className={`mr-3 rounded-full p-2 ${isDark ? 'bg-orange-900/60' : 'bg-orange-100'}`}
              >
                <Icon name="lightning-bolt" size={22} color="#f97316" />
              </View>
              <View>
                <Text className={`text-xs ${isDark ? 'text-slate-300' : 'text-gray-600'}`}>
                  Avg Power
                </Text>
                <Text className={`text-xl font-bold ${isDark ? 'text-slate-50' : 'text-gray-900'}`}>
                  {historicalData.power > 0 ? (
                    <>
                      {historicalData.power}{' '}
                      <Text className={`text-sm ${isDark ? 'text-slate-200' : 'text-gray-900'}`}>
                        w
                      </Text>
                    </>
                  ) : (
                    '--'
                  )}
                </Text>
              </View>
            </View>
            <View className="flex-row items-center">
              <View
                className={`mr-3 rounded-full p-2 ${isDark ? 'bg-blue-900/60' : 'bg-blue-100'}`}
              >
                <Icon name="map-marker-distance" size={22} color="#2196f3" />
              </View>
              <View>
                <Text className={`text-xs ${isDark ? 'text-slate-300' : 'text-gray-600'}`}>
                  Distance
                </Text>
                <Text className={`text-xl font-bold ${isDark ? 'text-slate-50' : 'text-gray-900'}`}>
                  {historicalData.distance > 0 ? (
                    <>
                      {historicalData.distance}{' '}
                      <Text className={`text-sm ${isDark ? 'text-slate-200' : 'text-gray-900'}`}>
                        km
                      </Text>
                    </>
                  ) : (
                    '--'
                  )}
                </Text>
              </View>
            </View>
          </View>
          {/* Time Stats */}
          <View
            className={`mb-3 w-[48%] rounded-xl border p-4 shadow-sm ${
              isDark ? 'border-purple-700 bg-purple-950' : 'border-purple-100 bg-purple-50'
            }`}
          >
            <Text className={`mb-1 text-xs ${isDark ? 'text-slate-300' : 'text-gray-600'}`}>
              Elapsed Time
            </Text>
            <Text
              className={`mb-3 text-2xl font-bold ${isDark ? 'text-slate-50' : 'text-gray-900'}`}
            >
              {historicalData.timeDuration > 0
                ? formatTimeDuration(historicalData.timeDuration)
                : '--'}
            </Text>
            <Text className={`mb-1 text-xs ${isDark ? 'text-slate-300' : 'text-gray-600'}`}>
              Paused Time
            </Text>
            <Text className={`text-xl font-bold ${isDark ? 'text-slate-50' : 'text-gray-900'}`}>
              {historicalData.pausedTime}
            </Text>
          </View>
          {/* Start/End Time */}
          <View
            className={`mb-3 w-[48%] rounded-xl border p-4 shadow-sm ${
              isDark ? 'border-indigo-700 bg-indigo-950' : 'border-indigo-100 bg-indigo-50'
            }`}
          >
            <Text className={`mb-1 text-xs ${isDark ? 'text-slate-300' : 'text-gray-600'}`}>
              Starting Time
            </Text>
            <Text
              className={`mb-3 text-xl font-bold ${isDark ? 'text-slate-50' : 'text-gray-900'}`}
            >
              {historicalData.startTime}
            </Text>
            <Text className={`mb-1 text-xs ${isDark ? 'text-slate-300' : 'text-gray-600'}`}>
              Ending Time
            </Text>
            <Text className={`text-xl font-bold ${isDark ? 'text-slate-50' : 'text-gray-900'}`}>
              {historicalData.endTime}
            </Text>
          </View>
          {/* Heart Rate */}
          <View
            className={`mb-3 w-[48%] rounded-xl border p-4 shadow-sm ${
              isDark ? 'border-red-700 bg-red-950' : 'border-red-100 bg-red-50'
            }`}
          >
            <View
              className={`mb-2 self-start rounded-full p-2 ${
                isDark ? 'bg-red-900/60' : 'bg-red-100'
              }`}
            >
              <Icon name="heart-pulse" size={22} color="#e53935" />
            </View>
            <Text className={`text-xs ${isDark ? 'text-slate-300' : 'text-gray-600'}`}>
              Avg Heart Rate
            </Text>
            <Text className={`text-2xl font-bold ${isDark ? 'text-slate-50' : 'text-gray-900'}`}>
              {historicalData.heartRate > 0 ? (
                <>
                  {historicalData.heartRate}{' '}
                  <Text className={`text-sm ${isDark ? 'text-slate-200' : 'text-gray-900'}`}>
                    bpm
                  </Text>
                </>
              ) : (
                '--'
              )}
            </Text>
          </View>
          {/* Speed */}
          <View
            className={`mb-3 w-[48%] rounded-xl border p-4 shadow-sm ${
              isDark ? 'border-green-700 bg-green-950' : 'border-green-100 bg-green-50'
            }`}
          >
            <View
              className={`mb-2 self-start rounded-full p-2 ${
                isDark ? 'bg-green-900/60' : 'bg-green-100'
              }`}
            >
              <Icon name="speedometer" size={22} color="#4caf50" />
            </View>
            <Text className={`text-xs ${isDark ? 'text-slate-300' : 'text-gray-600'}`}>
              Avg Speed
            </Text>
            <Text className={`text-2xl font-bold ${isDark ? 'text-slate-50' : 'text-gray-900'}`}>
              {historicalData.speed > 0 ? (
                <>
                  {historicalData.speed.toFixed(1)}{' '}
                  <Text className={`text-sm ${isDark ? 'text-slate-200' : 'text-gray-900'}`}>
                    km/h
                  </Text>
                </>
              ) : (
                '--'
              )}
            </Text>
          </View>
          {/* Cadence */}
          <View
            className={`mb-3 w-full rounded-xl border p-4 shadow-sm ${
              isDark ? 'border-violet-700 bg-violet-950' : 'border-violet-100 bg-violet-50'
            }`}
          >
            <View className="flex-row items-center">
              <View
                className={`mr-3 rounded-full p-2 ${isDark ? 'bg-violet-900/60' : 'bg-violet-100'}`}
              >
                <Icon name="repeat" size={22} color="#9c27b0" />
              </View>
              <View>
                <Text className={`text-xs ${isDark ? 'text-slate-300' : 'text-gray-600'}`}>
                  Avg Cadence
                </Text>
                <Text
                  className={`text-2xl font-bold ${isDark ? 'text-slate-50' : 'text-gray-900'}`}
                >
                  {historicalData.cadence > 0 ? (
                    <>
                      {historicalData.cadence}{' '}
                      <Text className={`text-sm ${isDark ? 'text-slate-200' : 'text-gray-900'}`}>
                        rpm
                      </Text>
                    </>
                  ) : (
                    '--'
                  )}
                </Text>
              </View>
            </View>
          </View>
        </View>
        {/* Feedback Box - TODO: Load from Firestore session document */}
        <View
          className={`mb-6 rounded-lg border-l-4 p-4 shadow-sm ${
            isDark ? 'border-rose-500 bg-rose-950' : 'border-rose-500 bg-rose-50'
          }`}
        >
          <Text
            className={`mb-2 text-base font-bold ${isDark ? 'text-slate-50' : 'text-gray-900'}`}
          >
            📝 Coach&apos;s feedback
          </Text>
          <Text className={`text-sm leading-5 ${isDark ? 'text-slate-200' : 'text-gray-700'}`}>
            Strong ride today! Keep cadence steady on climbs.
          </Text>
        </View>

        {/* Action Buttons */}
        <View className="mb-8 flex-row gap-3">
          {/* Pause/Resume Button */}
          <TouchableOpacity
            onPress={() => {
              setIsFetchingPaused(!isFetchingPaused);
              console.log(
                `[Performance] ${
                  !isFetchingPaused ? '⏸️ Pausing' : '▶️ Resuming'
                } live data fetching`
              );
            }}
            className={`h-12 w-24 items-center justify-center rounded-xl ${
              isFetchingPaused ? 'bg-green-500 active:bg-green-600' : 'bg-red-500 active:bg-red-600'
            }`}
          >
            <Text className="text-base font-bold text-white">
              {isFetchingPaused ? '▶ Resume' : '⏸ Pause'}
            </Text>
          </TouchableOpacity>

          {/* Save Data Button - Uses DataSaving component to calculate averages from all fetched data */}
          <DataSaving
            athleteId={selectedAthleteId}
            sessionId={sessionId}
            dataPoints={allDataPoints}
            fallbackData={
              // Pass fallback data if there's any meaningful data
              historicalData &&
              (historicalData.timeDuration > 0 ||
                historicalData.distance > 0 ||
                historicalData.heartRate > 0 ||
                historicalData.power > 0 ||
                historicalData.cadence > 0 ||
                historicalData.speed > 0)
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
      </View>
    );
}
