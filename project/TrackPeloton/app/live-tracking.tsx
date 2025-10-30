import { liveTrackingStyles } from "@/_utils/css";
import AthleteSelect from "@/components/AthleteSelect";
import LiveSessionHeader from "@/components/LiveSessionHeader";
import ConnectedDevicesList from "@/components/live-tracking/ConnectedDevicesList";
import DeviceModal from "@/components/live-tracking/DeviceModal";
import LiveDataGrid from "@/components/live-tracking/LiveDataGrid";
import { useBluetooth } from "@/hooks/useBluetooth";
import { useDeviceMonitoring } from "@/hooks/useDeviceMonitoring";
import { useSessionTimer } from "@/hooks/useSessionTimer";
import { MOCK_ATHLETE_LIVE_TRACKING } from "@/mock/constants";
import * as Sentry from "@sentry/react-native";
import React, { useEffect, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

const Livetracking = () => {
  // Custom hooks
  const {
    devices,
    connectedDevices,
    isScanning,
    scanForDevices,
    connectToDevice,
    disconnectDevice,
    disconnectAllDevices,
  } = useBluetooth();

  const { liveData, startDeviceMonitoring, resetLiveData, updateTimeDuration } =
    useDeviceMonitoring();

  const { elapsedTime, startSession, stopSession } = useSessionTimer();

  // UI state management
  const [athleteOpen, setAthleteOpen] = useState(false);
  const [athleteId, setAthleteId] = useState<string | null>(null);
  const [showDeviceModal, setShowDeviceModal] = useState(false);

  // Update elapsed time in live data
  useEffect(() => {
    updateTimeDuration(elapsedTime);
  }, [elapsedTime, updateTimeDuration]);

  // Handle first device connection
  const handleConnectDevice = async (device: any) => {
    try {
      const success = await connectToDevice(device);
      if (success) {
        // Start session timer when first device connects
        if (connectedDevices.length === 0) {
          startSession();
        }

        setShowDeviceModal(false);

        // Start monitoring this device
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

  return (
    <View style={liveTrackingStyles.container}>
      {/* Header */}
      <LiveSessionHeader
        sessionTitle="Hill Climb Interval" // to be fetched from firestore later (session info)
        trackingStatus="connected"
      />

      {/* Dropdown */}
      <View style={{ marginTop: 6, marginBottom: 16 }}>
        <AthleteSelect
          athletes={MOCK_ATHLETE_LIVE_TRACKING}
          value={athleteId}
          onChange={setAthleteId}
          open={athleteOpen}
          setOpen={setAthleteOpen}
          placeholder="Select athlete"
        />
      </View>

      <Text style={liveTrackingStyles.title}>Live Tracking</Text>

      {connectedDevices.length > 0 ? (
        <>
          <ConnectedDevicesList
            devices={connectedDevices}
            onDisconnect={disconnectDevice}
            onAddSensor={addMoreSensors}
            onDisconnectAll={handleDisconnectAll}
          />
          <LiveDataGrid
            liveData={liveData}
            deviceCount={connectedDevices.length}
          />
        </>
      ) : (
        <View style={liveTrackingStyles.buttonContainer}>
          <TouchableOpacity
            style={[
              liveTrackingStyles.button,
              isScanning && liveTrackingStyles.scanningButton,
            ]}
            onPress={handleScanForDevices}
          >
            <Text style={liveTrackingStyles.buttonText}>
              {isScanning ? "Stop Scanning" : "Scan for Devices"}
            </Text>
          </TouchableOpacity>

          <Text style={liveTrackingStyles.emptyText}>
            {isScanning
              ? "Scanning for Bluetooth devices..."
              : 'No devices found. Tap "Scan for Devices" to start.'}
          </Text>
        </View>
      )}

      {/* Device Selection Modal */}
      <DeviceModal
        visible={showDeviceModal}
        devices={devices}
        isScanning={isScanning}
        onClose={closeDeviceModal}
        onConnectDevice={handleConnectDevice}
      />
    </View>
  );
};

export default Livetracking;
