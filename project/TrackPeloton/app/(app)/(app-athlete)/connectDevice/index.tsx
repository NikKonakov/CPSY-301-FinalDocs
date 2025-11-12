/**
 * @file Connect Device Page (Athlete)
 * @description Bluetooth device connection interface for athletes to pair sensors
 *
 * Features:
 * - Bluetooth Low Energy (BLE) device scanning and connection
 * - Multi-device support (heart rate, cadence, power meters)
 * - Real-time device monitoring with live data display
 * - Session timer integration
 * - Pause/Resume functionality
 * - Data aggregation and averaging
 * - Save session summaries to Firestore
 * - User-friendly connection instructions
 * - Sentry error tracking integration
 *
 * @module app/(app)/(app-athlete)/connect-device
 */

import ConnectedDevicesList from "@/components/live-tracking/ConnectedDevicesList";
import DeviceModal from "@/components/live-tracking/DeviceModal";
import { Icon } from "@/components/ui/icon";
import { useSession } from "@/context/authContext";
import { DB, setDocument } from "@/firebase/firestoreFunctions";
import { FirebaseAuthUser } from "@/types/authTypes";
import { useBluetooth } from "@/hooks/useBluetooth";
import { useDeviceMonitoring } from "@/hooks/useDeviceMonitoring";
import { useSessionTimer } from "@/hooks/useSessionTimer";
import { addDoc, collection } from "@react-native-firebase/firestore";
import * as Sentry from "@sentry/react-native";
import { Pause, Play, RefreshCw } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

/**
 * Connect Device Component
 * Main interface for Bluetooth device connection and management
 *
 * @returns {JSX.Element} Device connection interface
 */
export default function ConnectDevice() {
  // Bluetooth device management
  const {
    devices,
    connectedDevices,
    isScanning,
    scanForDevices,
    connectToDevice,
    disconnectDevice,
    disconnectAllDevices,
  } = useBluetooth();

  // Device monitoring and data collection
  const { liveData, startDeviceMonitoring, resetLiveData, updateTimeDuration } =
    useDeviceMonitoring();

  // Session timing
  const { elapsedTime, startSession, stopSession, isSessionActive } =
    useSessionTimer();

  // Get current user ID for Firebase updates
  const { userData } = useSession();
  const currentUserId = (userData as FirebaseAuthUser)?.id;

  // Ref to access current liveData in interval callbacks (avoids stale closures)
  const liveDataRef = useRef(liveData);
  useEffect(() => {
    liveDataRef.current = liveData;
  }, [liveData]);

  // UI state management
  const [showDeviceModal, setShowDeviceModal] = useState(false);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);
  const fadeAnim = useState(new Animated.Value(0))[0];

  // Tracking status
  const [trackingStatus, setTrackingStatus] = useState<
    "disconnected" | "connecting" | "connected"
  >("disconnected");

  // Aggregation for averages (sums and sample counts)
  const metricsAggRef = useRef({
    hrSum: 0,
    hrCount: 0,
    cadenceSum: 0,
    cadenceCount: 0,
    powerSum: 0,
    powerCount: 0,
    speedSum: 0,
    speedCount: 0,
  });

  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Synchronize pause state with ref
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  // Fade in animation on mount
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  // Synchronize elapsed time with device monitoring
  useEffect(() => {
    updateTimeDuration(elapsedTime);
  }, [elapsedTime, updateTimeDuration]);

  // ========== Real-time Firebase Updates ==========
  // Updates Firebase every second with current live sensor data
  // This allows coaches to see athlete data in real-time on live-tracking.tsx
  useEffect(() => {
    let firebaseUpdateInterval: NodeJS.Timeout;

    // Only update if ALL conditions are met:
    // 1. Current user ID exists (athlete is logged in)
    // 2. At least one device is connected (connectedDevices.length > 0)
    // 3. Session is not paused (!paused)
    // 4. Session has started (sessionStartTime exists)
    if (
      currentUserId &&
      connectedDevices.length > 0 &&
      !paused &&
      sessionStartTime
    ) {
      // Set up interval to run every 1000ms (1 second)
      firebaseUpdateInterval = setInterval(async () => {
        try {
          // Access current liveData via ref to avoid stale closures
          // (The ref always has the latest value, even inside the interval callback)
          const currentData = liveDataRef.current;

          // Calculate distance from current speed and duration
          // Formula: distance (km) = speed (km/h) × time (hours)
          // time (hours) = durationSeconds / 3600
          const durationSeconds = currentData.timeDuration || 0;
          const distance =
            currentData.speed > 0
              ? parseFloat(
                  (currentData.speed * (durationSeconds / 3600)).toFixed(2)
                )
              : 0;

          // Update livedata collection in Firebase with current live metrics
          // This creates/updates a document at: livedata/{currentUserId}
          // Coaches can read this data in real-time from live-tracking.tsx
          await setDocument(
            {
              id: currentUserId,
              heartRate: currentData.heartRate,
              cadence: currentData.cadence,
              power: currentData.power,
              speed: currentData.speed,
              distance,
              updatedAt: new Date(),
            },
            "livedata"
          );

          Sentry.addBreadcrumb({
            category: "live_tracking",
            message: "Updated Firebase with live data",
            level: "info",
            data: {
              userId: currentUserId,
              heartRate: currentData.heartRate,
              cadence: currentData.cadence,
              power: currentData.power,
              speed: currentData.speed,
            },
          });
        } catch (error) {
          // Log errors but don't crash - the interval will continue running
          console.error("Failed to update Firebase with live data:", error);
          Sentry.captureException(error, {
            tags: {
              feature: "live_tracking",
              action: "update_live_data",
            },
            extra: {
              userId: currentUserId,
            },
          });
        }
      }, 1000); // Update every second (1000 milliseconds)
    }

    // Cleanup: Clear the interval when:
    // - Component unmounts
    // - Any dependency changes (currentUserId, connectedDevices.length, paused, sessionStartTime)
    // This prevents memory leaks and unnecessary updates
    return () => {
      if (firebaseUpdateInterval) clearInterval(firebaseUpdateInterval);
    };
  }, [currentUserId, connectedDevices.length, paused, sessionStartTime]);

  // Update aggregations when live data changes (if not paused)
  useEffect(() => {
    if (!pausedRef.current && connectedDevices.length > 0) {
      if (liveData.heartRate > 0) {
        metricsAggRef.current.hrSum += liveData.heartRate;
        metricsAggRef.current.hrCount += 1;
      }
      if (liveData.cadence > 0) {
        metricsAggRef.current.cadenceSum += liveData.cadence;
        metricsAggRef.current.cadenceCount += 1;
      }
      if (liveData.power > 0) {
        metricsAggRef.current.powerSum += liveData.power;
        metricsAggRef.current.powerCount += 1;
      }
      if (liveData.speed > 0) {
        metricsAggRef.current.speedSum += liveData.speed;
        metricsAggRef.current.speedCount += 1;
      }
    }
  }, [liveData, connectedDevices.length]);

  /**
   * Handle Device Connection
   * Connects to a Bluetooth device and starts monitoring
   * Automatically starts a session if this is the first device
   *
   * @param {any} device - BLE device object to connect
   */
  const handleConnectDevice = async (device: any) => {
    try {
      setTrackingStatus("connecting");
      const success = await connectToDevice(device);
      if (success) {
        // Start session automatically on first device connection
        if (connectedDevices.length === 0 && !isSessionActive) {
          startSession();
          setSessionStartTime(Date.now());
          // Reset aggregations for a fresh session
          metricsAggRef.current = {
            hrSum: 0,
            hrCount: 0,
            cadenceSum: 0,
            cadenceCount: 0,
            powerSum: 0,
            powerCount: 0,
            speedSum: 0,
            speedCount: 0,
          };
        }
        setShowDeviceModal(false);
        setTrackingStatus("connected");
        await startDeviceMonitoring(device, connectedDevices);

        Sentry.addBreadcrumb({
          category: "live_tracking",
          message: `Device connected and monitoring started: ${device.name}`,
          level: "info",
        });
      } else {
        setTrackingStatus("disconnected");
      }
    } catch (error) {
      setTrackingStatus("disconnected");
      Sentry.captureException(error, {
        tags: { feature: "live_tracking", action: "connect_device" },
        extra: { deviceId: device.id, deviceName: device.name },
      });
    }
  };

  /**
   * Handle Disconnect All Devices
   * Disconnects all connected devices, resets data, and stops session
   */
  const handleDisconnectAll = async () => {
    try {
      await disconnectAllDevices();
      resetLiveData();
      stopSession();
      setSessionStartTime(null);
      setTrackingStatus("disconnected");
      setPaused(false);
      // Reset aggregations
      metricsAggRef.current = {
        hrSum: 0,
        hrCount: 0,
        cadenceSum: 0,
        cadenceCount: 0,
        powerSum: 0,
        powerCount: 0,
        speedSum: 0,
        speedCount: 0,
      };

      Sentry.addBreadcrumb({
        category: "live_tracking",
        message: "All devices disconnected and session stopped",
        level: "info",
      });
    } catch (error) {
      Sentry.captureException(error, {
        tags: { feature: "live_tracking", action: "disconnect_all" },
      });
    }
  };

  /**
   * Handle Scan For Devices
   * Opens device modal and initiates BLE scan
   */
  const handleScanForDevices = () => {
    try {
      setShowDeviceModal(true);
      scanForDevices();
    } catch (error) {
      Sentry.captureException(error, {
        tags: { feature: "live_tracking", action: "scan" },
      });
    }
  };

  /**
   * Add More Sensors
   * Allows users to add additional sensors during an active session
   */
  const addMoreSensors = () => {
    try {
      handleScanForDevices();
      Sentry.addBreadcrumb({
        category: "live_tracking",
        message: "User initiated add more sensors",
        level: "info",
      });
    } catch (error) {
      Sentry.captureException(error, {
        tags: { feature: "live_tracking", action: "add_sensors" },
      });
    }
  };

  /**
   * Close Device Modal
   * Closes the device selection modal
   */
  const closeDeviceModal = () => {
    try {
      setShowDeviceModal(false);
      Sentry.addBreadcrumb({
        category: "live_tracking",
        message: "Device modal closed",
        level: "info",
      });
    } catch (error) {
      Sentry.captureException(error, {
        tags: { feature: "live_tracking", action: "close_modal" },
      });
    }
  };

  /**
   * Toggle Pause/Resume
   * Pauses or resumes data aggregation
   */
  const onTogglePause = () => {
    setPaused((p) => !p);
    Sentry.addBreadcrumb({
      category: "live_tracking",
      message: `Session ${paused ? "resumed" : "paused"}`,
      level: "info",
    });
  };

  /**
   * Refresh Devices
   * Re-scans for devices
   */
  const onRefresh = () => {
    try {
      handleScanForDevices();
      Sentry.addBreadcrumb({
        category: "live_tracking",
        message: "Device scan refreshed",
        level: "info",
      });
    } catch (error) {
      Sentry.captureException(error, {
        tags: { feature: "live_tracking", action: "refresh" },
      });
    }
  };

  /**
   * Format time duration from seconds to HH:MM:SS or MM:SS
   */
  const formatTimeDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    } else {
      return `${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
  };

  /**
   * End Tracking and Save Summary
   * Calculates averages, saves to Firestore, and disconnects devices
   */
  const endTrackingAndSave = async () => {
    try {
      const endedAt = new Date();
      const durationSeconds = sessionStartTime
        ? Math.max(0, Math.floor((Date.now() - sessionStartTime) / 1000))
        : liveData.timeDuration || 0;

      // Validate we have updated data from at least one sensor or time
      const hasAnyMetric =
        metricsAggRef.current.hrCount > 0 ||
        metricsAggRef.current.cadenceCount > 0 ||
        metricsAggRef.current.powerCount > 0 ||
        metricsAggRef.current.speedCount > 0 ||
        durationSeconds > 0;

      if (!hasAnyMetric) {
        Alert.alert(
          "No Data",
          "No live data was recorded yet. Please connect a sensor and try again."
        );
        return;
      }

      // Calculate averages
      const hrAvg =
        metricsAggRef.current.hrCount > 0
          ? Math.round(
              metricsAggRef.current.hrSum / metricsAggRef.current.hrCount
            )
          : 0;
      const cadenceAvg =
        metricsAggRef.current.cadenceCount > 0
          ? Math.round(
              metricsAggRef.current.cadenceSum /
                metricsAggRef.current.cadenceCount
            )
          : 0;
      const powerAvg =
        metricsAggRef.current.powerCount > 0
          ? Math.round(
              metricsAggRef.current.powerSum / metricsAggRef.current.powerCount
            )
          : 0;
      const speedAvg =
        metricsAggRef.current.speedCount > 0
          ? parseFloat(
              (
                metricsAggRef.current.speedSum /
                metricsAggRef.current.speedCount
              ).toFixed(1)
            )
          : 0;

      // Compute distance in kilometers from average speed (km/h) and duration (s)
      const distance = parseFloat(
        (speedAvg * (durationSeconds / 3600)).toFixed(2)
      );

      const payload = {
        sessionTitle: "Personal Training Session",
        metrics: {
          heartRate: hrAvg,
          cadence: cadenceAvg,
          power: powerAvg,
          speed: speedAvg,
          distance,
          durationSeconds,
        },
        deviceCount: connectedDevices.length,
        startedAt: sessionStartTime ? new Date(sessionStartTime) : null,
        endedAt,
        createdAt: new Date(),
      };

      // Save to Firestore
      await addDoc(collection(DB, "sessionSummaries"), payload);

      Alert.alert(
        "Summary Saved",
        `Session completed!\n\nDuration: ${formatTimeDuration(durationSeconds)}\nAvg Heart Rate: ${hrAvg} bpm\nAvg Speed: ${speedAvg} km/h\nDistance: ${distance} km`,
        [{ text: "OK" }]
      );

      Sentry.addBreadcrumb({
        category: "live_tracking",
        message: "Session summary saved successfully",
        level: "info",
        data: {
          duration: durationSeconds,
          deviceCount: connectedDevices.length,
        },
      });

      // Cleanup
      await handleDisconnectAll();
    } catch (error) {
      console.error("Failed to save summary:", error);
      Sentry.captureException(error, {
        tags: { feature: "live_tracking", action: "save_summary" },
      });
      Alert.alert(
        "Save Failed",
        "Could not save the summary. Please try again.",
        [{ text: "OK" }]
      );
    }
  };

  /**
   * Handle End Session
   * Wrapper for ending the tracking session
   */
  const handleEndSession = async () => {
    Alert.alert(
      "End Session",
      "Do you want to save this session before ending?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "End Without Saving",
          style: "destructive",
          onPress: handleDisconnectAll,
        },
        {
          text: "Save & End",
          onPress: endTrackingAndSave,
        },
      ]
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <ScrollView
        className="flex-1 bg-gray-50"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 20,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={{ opacity: fadeAnim }}>
          {/* Header Section */}
          <View className="mt-5 mb-8">
            <Text className="text-3xl font-bold text-gray-900 mb-2 tracking-tight">
              Connect Devices
            </Text>
            <Text className="text-base text-gray-600 font-medium">
              {currentDate}
            </Text>
          </View>

          {/* Device Connection Section */}
          {connectedDevices.length > 0 ? (
            <View className="mb-6">
              <ConnectedDevicesList
                devices={connectedDevices}
                onDisconnect={disconnectDevice}
                onAddSensor={addMoreSensors}
                onDisconnectAll={handleDisconnectAll}
              />

              {/* Status Card */}
              <View className="bg-white rounded-2xl p-5 flex-row items-center shadow-sm mt-4">
                <View
                  className="w-12 h-12 rounded-full items-center justify-center mr-4"
                  style={{
                    backgroundColor:
                      trackingStatus === "connected"
                        ? "#d1fae5"
                        : trackingStatus === "connecting"
                          ? "#fef3c7"
                          : "#fee2e2",
                  }}
                >
                  <Text
                    className="text-2xl font-semibold"
                    style={{
                      color:
                        trackingStatus === "connected"
                          ? "#10b981"
                          : trackingStatus === "connecting"
                            ? "#f59e0b"
                            : "#ef4444",
                    }}
                  >
                    {trackingStatus === "connected"
                      ? "✓"
                      : trackingStatus === "connecting"
                        ? "⟳"
                        : "✕"}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-lg font-semibold text-gray-900 mb-1">
                    {trackingStatus === "connected"
                      ? paused
                        ? "Session Paused"
                        : "Active Session"
                      : trackingStatus === "connecting"
                        ? "Connecting..."
                        : "Disconnected"}
                  </Text>
                  <Text className="text-sm text-gray-600">
                    {connectedDevices.length} device
                    {connectedDevices.length !== 1 ? "s" : ""} monitoring
                  </Text>
                </View>
              </View>

              {/* Live Data Grid */}
              <View className="bg-white rounded-2xl p-5 mt-4 shadow-sm">
                <Text className="text-lg font-semibold text-gray-900 mb-4">
                  Live Metrics
                </Text>
                <View className="flex-row justify-between mb-4">
                  <View className="flex-1 bg-gray-50 rounded-xl p-4 mx-1">
                    <Text className="text-xs text-gray-600 font-medium mb-2">
                      Heart Rate
                    </Text>
                    <Text className="text-xl font-bold text-gray-900">
                      {liveData.heartRate > 0
                        ? `${liveData.heartRate} bpm`
                        : "--"}
                    </Text>
                  </View>
                  <View className="flex-1 bg-gray-50 rounded-xl p-4 mx-1">
                    <Text className="text-xs text-gray-600 font-medium mb-2">
                      Speed
                    </Text>
                    <Text className="text-xl font-bold text-gray-900">
                      {liveData.speed > 0
                        ? `${liveData.speed.toFixed(1)} km/h`
                        : "--"}
                    </Text>
                  </View>
                </View>
                <View className="flex-row justify-between mb-4">
                  <View className="flex-1 bg-gray-50 rounded-xl p-4 mx-1">
                    <Text className="text-xs text-gray-600 font-medium mb-2">
                      Power
                    </Text>
                    <Text className="text-xl font-bold text-gray-900">
                      {liveData.power > 0 ? `${liveData.power} W` : "--"}
                    </Text>
                  </View>
                  <View className="flex-1 bg-gray-50 rounded-xl p-4 mx-1">
                    <Text className="text-xs text-gray-600 font-medium mb-2">
                      Cadence
                    </Text>
                    <Text className="text-xl font-bold text-gray-900">
                      {liveData.cadence > 0 ? `${liveData.cadence} rpm` : "--"}
                    </Text>
                  </View>
                </View>
                <View className="flex-row justify-between">
                  <View className="flex-1 bg-gray-50 rounded-xl p-4 mx-1">
                    <Text className="text-xs text-gray-600 font-medium mb-2">
                      Time
                    </Text>
                    <Text className="text-xl font-bold text-gray-900">
                      {formatTimeDuration(liveData.timeDuration)}
                    </Text>
                  </View>
                  <View className="flex-1 bg-gray-50 rounded-xl p-4 mx-1">
                    <Text className="text-xs text-gray-600 font-medium mb-2">
                      Devices
                    </Text>
                    <Text className="text-xl font-bold text-gray-900">
                      {connectedDevices.length}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Control Buttons */}
              <View className="flex-row mt-4 gap-3">
                <TouchableOpacity
                  className="flex-1 flex-row items-center justify-center py-3.5 px-4 rounded-xl bg-amber-100 shadow-sm"
                  onPress={onTogglePause}
                  activeOpacity={0.8}
                >
                  <Icon as={paused ? Play : Pause} size={20} color="#f59e0b" />
                  <Text className="text-base font-semibold ml-2 text-amber-600">
                    {paused ? "Resume" : "Pause"}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-1 flex-row items-center justify-center py-3.5 px-4 rounded-xl bg-blue-100 shadow-sm"
                  onPress={onRefresh}
                  activeOpacity={0.8}
                >
                  <Icon as={RefreshCw} size={20} color="#3b82f6" />
                  <Text className="text-base font-semibold ml-2 text-blue-600">
                    Refresh
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View className="bg-white rounded-3xl p-10 items-center mb-6 shadow-sm">
              <View className="w-20 h-20 rounded-full bg-gray-100 items-center justify-center mb-5">
                <Text className="text-4xl">📡</Text>
              </View>
              <Text className="text-xl font-semibold text-gray-900 mb-2">
                No Devices Connected
              </Text>
              <Text className="text-base text-gray-600 text-center mb-7 px-5">
                {isScanning
                  ? "Searching for nearby devices..."
                  : "Start by scanning for Bluetooth devices"}
              </Text>

              <TouchableOpacity
                className={`py-4 px-8 rounded-xl shadow-md ${
                  isScanning ? "bg-gray-600" : "bg-blue-500"
                }`}
                onPress={handleScanForDevices}
                activeOpacity={0.8}
              >
                <Text className="text-white text-base font-semibold">
                  {isScanning ? "⏸ Stop Scanning" : "🔍 Scan for Devices"}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <DeviceModal
            visible={showDeviceModal}
            devices={devices}
            isScanning={isScanning}
            onClose={closeDeviceModal}
            onConnectDevice={handleConnectDevice}
          />

          {/* Instructions Card */}
          <View className="bg-white rounded-3xl p-6 mb-6 shadow-sm">
            <View className="flex-row items-center mb-5">
              <Text className="text-2xl mr-3">💡</Text>
              <Text className="text-lg font-semibold text-gray-900">
                Quick Guide
              </Text>
            </View>

            <View className="flex-row items-start mb-4">
              <View className="w-7 h-7 rounded-full bg-blue-50 items-center justify-center mr-3 mt-0.5">
                <Text className="text-sm font-semibold text-blue-600">1</Text>
              </View>
              <Text className="flex-1 text-base text-gray-700 leading-6">
                Turn on your Bluetooth device and enable pairing mode
              </Text>
            </View>

            <View className="flex-row items-start mb-4">
              <View className="w-7 h-7 rounded-full bg-blue-50 items-center justify-center mr-3 mt-0.5">
                <Text className="text-sm font-semibold text-blue-600">2</Text>
              </View>
              <Text className="flex-1 text-base text-gray-700 leading-6">
                Tap &quot;Scan for Devices&quot; to find nearby sensors
              </Text>
            </View>

            <View className="flex-row items-start">
              <View className="w-7 h-7 rounded-full bg-blue-50 items-center justify-center mr-3 mt-0.5">
                <Text className="text-sm font-semibold text-blue-600">3</Text>
              </View>
              <Text className="flex-1 text-base text-gray-700 leading-6">
                Select and connect your device to begin monitoring
              </Text>
            </View>
          </View>

          {/* End Session Button */}
          {connectedDevices.length > 0 && isSessionActive && (
            <TouchableOpacity
              className="bg-red-500 p-4.5 rounded-2xl items-center shadow-md"
              onPress={handleEndSession}
              activeOpacity={0.8}
            >
              <Text className="text-white text-lg font-semibold">
                End Tracking & Save Summary
              </Text>
            </TouchableOpacity>
          )}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}
