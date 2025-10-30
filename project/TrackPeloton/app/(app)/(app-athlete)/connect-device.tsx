/**
 * @file Connect Device Page (Athlete)
 * @description Bluetooth device connection interface for athletes to pair sensors
 *
 * Features:
 * - Bluetooth Low Energy (BLE) device scanning and connection
 * - Multi-device support (heart rate, cadence, power meters)
 * - Real-time device monitoring
 * - Session timer integration
 * - User-friendly connection instructions
 * - Sentry error tracking integration
 *
 * @module app/(app)/(app-athlete)/connect-device
 */

import ConnectedDevicesList from "@/components/live-tracking/ConnectedDevicesList";
import DeviceModal from "@/components/live-tracking/DeviceModal";
import { useBluetooth } from "@/hooks/useBluetooth";
import { useDeviceMonitoring } from "@/hooks/useDeviceMonitoring";
import { useSessionTimer } from "@/hooks/useSessionTimer";
import * as Sentry from "@sentry/react-native";
import { useEffect, useState } from "react";
import {
  Animated,
  SafeAreaView,
  ScrollView,
  StyleSheet,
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
  const { startDeviceMonitoring, resetLiveData, updateTimeDuration } =
    useDeviceMonitoring();

  // Session timing
  const { elapsedTime, startSession, stopSession, isSessionActive } =
    useSessionTimer();

  // UI state management
  const [showDeviceModal, setShowDeviceModal] = useState(false);
  const fadeAnim = useState(new Animated.Value(0))[0];

  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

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

  /**
   * Handle Device Connection
   * Connects to a Bluetooth device and starts monitoring
   * Automatically starts a session if this is the first device
   *
   * @param {any} device - BLE device object to connect
   */
  const handleConnectDevice = async (device: any) => {
    try {
      const success = await connectToDevice(device);
      if (success) {
        // Start session automatically on first device connection
        if (connectedDevices.length === 0 && !isSessionActive) {
          startSession();
        }
        setShowDeviceModal(false);
        await startDeviceMonitoring(device, connectedDevices);

        Sentry.addBreadcrumb({
          category: "live_tracking",
          message: `Device connected and monitoring started: ${device.name}`,
          level: "info",
        });
      }
    } catch (error) {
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
   * Handle End Session
   * Wrapper for disconnecting all devices and ending the tracking session
   */
  const handleEndSession = async () => {
    await handleDisconnectAll();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={{ opacity: fadeAnim }}>
          {/* Header Section */}
          <View style={styles.header}>
            <Text style={styles.title}>Connect Devices</Text>
            <Text style={styles.date}>{currentDate}</Text>
          </View>

          {/* Device Connection Section */}
          {connectedDevices.length > 0 ? (
            <View style={styles.connectedSection}>
              <ConnectedDevicesList
                devices={connectedDevices}
                onDisconnect={disconnectDevice}
                onAddSensor={addMoreSensors}
                onDisconnectAll={handleDisconnectAll}
              />

              {/* Status Card */}
              <View style={styles.statusCard}>
                <View style={styles.statusIcon}>
                  <Text style={styles.statusIconText}>✓</Text>
                </View>
                <View style={styles.statusContent}>
                  <Text style={styles.statusTitle}>Active Session</Text>
                  <Text style={styles.statusText}>
                    {connectedDevices.length} device
                    {connectedDevices.length !== 1 ? "s" : ""} monitoring
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <Text style={styles.emptyIcon}>📡</Text>
              </View>
              <Text style={styles.emptyTitle}>No Devices Connected</Text>
              <Text style={styles.emptySubtitle}>
                {isScanning
                  ? "Searching for nearby devices..."
                  : "Start by scanning for Bluetooth devices"}
              </Text>

              <TouchableOpacity
                style={[
                  styles.scanButton,
                  isScanning && styles.scanButtonActive,
                ]}
                onPress={handleScanForDevices}
                activeOpacity={0.8}
              >
                <Text style={styles.scanButtonText}>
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
          <View style={styles.instructionsCard}>
            <View style={styles.instructionsHeader}>
              <Text style={styles.instructionsIcon}>💡</Text>
              <Text style={styles.instructionsTitle}>Quick Guide</Text>
            </View>

            <View style={styles.stepContainer}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>1</Text>
              </View>
              <Text style={styles.stepText}>
                Turn on your Bluetooth device and enable pairing mode
              </Text>
            </View>

            <View style={styles.stepContainer}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>2</Text>
              </View>
              <Text style={styles.stepText}>
                Tap &quot;Scan for Devices&quot; to find nearby sensors
              </Text>
            </View>

            <View style={styles.stepContainer}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>3</Text>
              </View>
              <Text style={styles.stepText}>
                Select and connect your device to begin monitoring
              </Text>
            </View>
          </View>

          {/* End Session Button */}
          {connectedDevices.length > 0 && isSessionActive && (
            <TouchableOpacity
              style={styles.endSessionButton}
              onPress={handleEndSession}
              activeOpacity={0.8}
            >
              <Text style={styles.endSessionButtonText}>End Session</Text>
            </TouchableOpacity>
          )}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  header: {
    marginTop: 20,
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  date: {
    fontSize: 15,
    color: "#6b7280",
    fontWeight: "500",
  },
  connectedSection: {
    marginBottom: 24,
  },
  statusCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    marginTop: 16,
  },
  statusIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#d1fae5",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  statusIconText: {
    fontSize: 24,
    color: "#10b981",
  },
  statusContent: {
    flex: 1,
  },
  statusTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 4,
  },
  statusText: {
    fontSize: 14,
    color: "#6b7280",
  },
  emptyState: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 40,
    alignItems: "center",
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  emptyIcon: {
    fontSize: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 15,
    color: "#6b7280",
    textAlign: "center",
    marginBottom: 28,
    paddingHorizontal: 20,
  },
  scanButton: {
    backgroundColor: "#3b82f6",
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    shadowColor: "#3b82f6",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  scanButtonActive: {
    backgroundColor: "#6b7280",
  },
  scanButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  instructionsCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  instructionsHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  instructionsIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  stepContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#eff6ff",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    marginTop: 2,
  },
  stepNumberText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#3b82f6",
  },
  stepText: {
    flex: 1,
    fontSize: 15,
    color: "#4b5563",
    lineHeight: 22,
  },
  endSessionButton: {
    backgroundColor: "#ef4444",
    padding: 18,
    borderRadius: 14,
    alignItems: "center",
    shadowColor: "#ef4444",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  endSessionButtonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
  },
});
