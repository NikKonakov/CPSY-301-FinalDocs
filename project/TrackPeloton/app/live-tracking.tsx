import AthleteSelect, { Athlete } from "@/components/AthleteSelect";
import LiveSessionHeader from "@/components/LiveSessionHeader";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Modal,
  PermissionsAndroid,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { BleManager } from "react-native-ble-plx";
// Enable test logging for development
const IS_TEST_LOGGING_ENABLED = false;

const Livetracking = () => {
  // useRef hook: Creates a persistent refrence to BLE Manager
  const bleManagerRef = useRef(new BleManager());
  // useState hook: Manages the state of the devices array
  const [devices, setDevices] = useState<any[]>([]);
  // Simple state management
  const [connectedDevices, setConnectedDevices] = useState<any[]>([]);
  const [isScanning, setIsScanning] = useState(false);

  // Dropdown state for athlete selection
  const [athleteOpen, setAthleteOpen] = useState(false);
  const [athleteId, setAthleteId] = useState<string | null>(null);

  // Tracking state
  const [paused, setPaused] = useState(false);

  // Demo athlete list (to be fetched from Firestore later)
  const athletes: Athlete[] = [
    { id: "a1", name: "John Doe" },
    { id: "a2", name: "Jane Doe" },
    { id: "a3", name: "Sam Smith" },
    { id: "a4", name: "Alice Johnson" },
    { id: "a5", name: "Bob Brown" },
    { id: "a6", name: "Charlie Davis" },
    { id: "a7", name: "Diana Evans" },
    { id: "a8", name: "Frank Green" },
    { id: "a9", name: "Grace Harris" },
    { id: "a10", name: "Henry Lee" },
  ];
  const [showDeviceModal, setShowDeviceModal] = useState(false);
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);

  // Live data from all sensors
  const [liveData, setLiveData] = useState({
    heartRate: 0,
    cadence: 0,
    power: 0,
    speed: 0,
    timeDuration: 0,
  });

  useEffect(() => {
    const requestBluetoothPermissions = async () => {
      try {
        if (Platform.OS === "android") {
          const permissionsToRequest = [
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
            PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
          ];

          const granted =
            await PermissionsAndroid.requestMultiple(permissionsToRequest);
          const allGranted = Object.values(granted).every(
            (permission) => permission === PermissionsAndroid.RESULTS.GRANTED
          );

          if (!allGranted) {
            Alert.alert(
              "Permissions Required",
              "Bluetooth permissions are required to scan for devices."
            );
            return false;
          }
        }
        return true;
      } catch (error) {
        console.error("Permission request error:", error);
        return false;
      }
    };

    requestBluetoothPermissions();
  }, []);

  // Global time tracking effect
  useEffect(() => {
    let timeInterval: NodeJS.Timeout;

    if (sessionStartTime) {
      timeInterval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - sessionStartTime) / 1000);
        setLiveData((prev) => ({ ...prev, timeDuration: elapsed }));
      }, 1000);
    }

    return () => {
      if (timeInterval) clearInterval(timeInterval);
    };
  }, [sessionStartTime]);

  const scanForDevices = () => {
    if (isScanning) {
      stopScan();
      return;
    }

    setDevices([]);
    setIsScanning(true);
    setShowDeviceModal(true);

    bleManagerRef.current.startDeviceScan(
      null,
      null,
      (error: any, device: any) => {
        if (error) {
          setIsScanning(false);
          return;
        }

        if (device && device.name) {
          setDevices((prevDevices: any[]) => {
            const exists = prevDevices.some((d) => d.id === device.id);
            if (!exists) {
              return [...prevDevices, device];
            }
            return prevDevices;
          });
        }
      }
    );
  };

  const stopScan = () => {
    bleManagerRef.current.stopDeviceScan();
    setIsScanning(false);
  };

  const connectToDevice = async (device: any) => {
    try {
      await device.connect();

      // Add device to connected list
      setConnectedDevices((prev) => [...prev, device]);

      // Start session timer when first device connects
      if (connectedDevices.length === 0) {
        setSessionStartTime(Date.now());
      }

      setShowDeviceModal(false);

      // Start monitoring this device
      await startDeviceMonitoring(device);
    } catch (error) {
      console.error("Failed to connect to device:", error);
    }
  };

  const disconnectDevice = async (device: any) => {
    try {
      await device.cancelConnection();
      setConnectedDevices((prev) => prev.filter((d) => d.id !== device.id));
    } catch (error) {
      console.error("Failed to disconnect:", error);
    }
  };

  const disconnectAllDevices = async () => {
    for (const device of connectedDevices) {
      await disconnectDevice(device);
    }
    setLiveData({
      heartRate: 0,
      cadence: 0,
      power: 0,
      speed: 0,
      timeDuration: 0,
    });
    setSessionStartTime(null);
  };

  const addMoreSensors = () => {
    setShowDeviceModal(true);
    scanForDevices();
  };

  const startDeviceMonitoring = async (device: any) => {
    try {
      if (IS_TEST_LOGGING_ENABLED)
        console.log("Starting device monitoring for:", device.name);
      await device.discoverAllServicesAndCharacteristics();

      // Get all available services
      const services = await device.services();
      if (IS_TEST_LOGGING_ENABLED)
        console.log(
          "Available services:",
          services.map((s: any) => s.uuid)
        );

      // Simple device type detection
      const deviceName = (device.name || "").toLowerCase();
      const isCadenceDevice = deviceName.includes("cadence");
      const isSpeedDevice = deviceName.includes("speed");

      // Standard Bluetooth SIG Service UUIDs
      const HEART_RATE_SERVICE = "0000180D-0000-1000-8000-00805F9B34FB";
      const CYCLING_SPEED_CADENCE_SERVICE =
        "00001816-0000-1000-8000-00805F9B34FB";
      const CYCLING_POWER_SERVICE = "00001818-0000-1000-8000-00805F9B34FB";

      // Standard Bluetooth SIG Characteristic UUIDs
      const HEART_RATE_CHARACTERISTIC = "00002A37-0000-1000-8000-00805F9B34FB";
      const CYCLING_SPEED_CADENCE_CHARACTERISTIC =
        "00002A5B-0000-1000-8000-00805F9B34FB";
      const CYCLING_POWER_CHARACTERISTIC =
        "00002A63-0000-1000-8000-00805F9B34FB";

      // Find and monitor heart rate
      try {
        for (const service of services) {
          if (
            service.uuid.toLowerCase().includes("180d") ||
            service.uuid === HEART_RATE_SERVICE
          ) {
            if (IS_TEST_LOGGING_ENABLED)
              console.log("Found heart rate service:", service.uuid);
            const characteristics = await service.characteristics();
            if (IS_TEST_LOGGING_ENABLED)
              console.log(
                "Heart rate characteristics:",
                characteristics.map((c: any) => c.uuid)
              );

            for (const char of characteristics) {
              if (
                char.uuid.toLowerCase().includes("2a37") ||
                char.uuid === HEART_RATE_CHARACTERISTIC
              ) {
                if (IS_TEST_LOGGING_ENABLED)
                  console.log(
                    "Setting up heart rate monitoring on characteristic:",
                    char.uuid
                  );
                char.monitor((error: any, characteristic: any) => {
                  if (error) {
                    console.error("Heart rate monitoring error:", error);
                    return;
                  }
                  if (characteristic && characteristic.value) {
                    const heartRate = parseHeartRateData(characteristic.value);
                    if (IS_TEST_LOGGING_ENABLED)
                      console.log("Real heart rate data received:", heartRate);

                    // Update live data
                    setLiveData((prev) => ({ ...prev, heartRate }));
                  }
                });
              }
            }
          }
        }
      } catch (error) {
        console.error("Heart rate service not available:", error);
      }

      // Find and monitor cycling speed and cadence (monitor all devices)
      try {
        for (const service of services) {
          if (
            service.uuid.toLowerCase().includes("1816") ||
            service.uuid === CYCLING_SPEED_CADENCE_SERVICE
          ) {
            if (IS_TEST_LOGGING_ENABLED)
              console.log("Found speed/cadence service:", service.uuid);
            const characteristics = await service.characteristics();
            if (IS_TEST_LOGGING_ENABLED)
              console.log(
                "Speed/cadence characteristics:",
                characteristics.map((c: any) => c.uuid)
              );

            for (const char of characteristics) {
              if (
                char.uuid.toLowerCase().includes("2a5b") ||
                char.uuid === CYCLING_SPEED_CADENCE_CHARACTERISTIC
              ) {
                if (IS_TEST_LOGGING_ENABLED)
                  console.log(
                    "Setting up speed/cadence monitoring on characteristic:",
                    char.uuid
                  );
                char.monitor((error: any, characteristic: any) => {
                  if (error) {
                    console.error("Speed/cadence monitoring error:", error);
                    return;
                  }
                  if (characteristic && characteristic.value) {
                    const { speed, cadence } = parseSpeedCadenceData(
                      characteristic.value
                    );
                    if (IS_TEST_LOGGING_ENABLED)
                      console.log("Real speed/cadence data received:", {
                        speed,
                        cadence,
                      });

                    // Update live data - always update if data is available
                    setLiveData((prev) => {
                      const newData = { ...prev };
                      if (speed > 0) newData.speed = speed;
                      if (cadence > 0) newData.cadence = cadence;
                      return newData;
                    });
                  }
                });
              }
            }
          }
        }
      } catch (error) {
        console.error("Speed/cadence service not available:", error);
      }

      // Find and monitor cycling power
      try {
        for (const service of services) {
          if (
            service.uuid.toLowerCase().includes("1818") ||
            service.uuid === CYCLING_POWER_SERVICE
          ) {
            if (IS_TEST_LOGGING_ENABLED)
              console.log("Found power service:", service.uuid);
            const characteristics = await service.characteristics();
            if (IS_TEST_LOGGING_ENABLED)
              console.log(
                "Power characteristics:",
                characteristics.map((c: any) => c.uuid)
              );

            for (const char of characteristics) {
              if (
                char.uuid.toLowerCase().includes("2a63") ||
                char.uuid === CYCLING_POWER_CHARACTERISTIC
              ) {
                if (IS_TEST_LOGGING_ENABLED)
                  console.log(
                    "Setting up power monitoring on characteristic:",
                    char.uuid
                  );
                char.monitor((error: any, characteristic: any) => {
                  if (error) {
                    console.error("Power monitoring error:", error);
                    return;
                  }
                  if (characteristic && characteristic.value) {
                    const power = parsePowerData(characteristic.value);
                    if (IS_TEST_LOGGING_ENABLED)
                      console.log("Real power data received:", power);

                    // Update live data
                    setLiveData((prev) => ({ ...prev, power }));
                  }
                });
              }
            }
          }
        }
      } catch (error) {
        console.error("Power service not available:", error);
      }

      // Time tracking is handled globally, not per device

      // Fallback: Try to monitor all characteristics for any data
      if (IS_TEST_LOGGING_ENABLED)
        console.log(
          "Setting up fallback monitoring for all characteristics..."
        );
      for (const service of services) {
        try {
          const characteristics = await service.characteristics();
          for (const char of characteristics) {
            if (char.isNotifiable || char.isIndicatable) {
              if (IS_TEST_LOGGING_ENABLED)
                console.log(
                  "Monitoring characteristic:",
                  char.uuid,
                  "in service:",
                  service.uuid
                );
              char.monitor((error: any, characteristic: any) => {
                if (error) {
                  console.error(
                    "Fallback monitoring error for",
                    char.uuid,
                    ":",
                    error
                  );
                  return;
                }
                if (characteristic && characteristic.value) {
                  if (IS_TEST_LOGGING_ENABLED)
                    console.log(
                      "Fallback data received from",
                      char.uuid,
                      ":",
                      characteristic.value
                    );
                  // Try to parse as different data types
                  try {
                    const bytes = new Uint8Array(characteristic.value);
                    if (bytes.length > 0) {
                      if (IS_TEST_LOGGING_ENABLED)
                        console.log("Raw data bytes:", Array.from(bytes));
                    }
                  } catch (e) {
                    if (IS_TEST_LOGGING_ENABLED)
                      console.log("Could not parse raw data");
                  }
                }
              });
            }
          }
        } catch (error) {
          console.error(
            "Error setting up fallback monitoring for service:",
            service.uuid,
            error
          );
        }
      }

      // Check if no data received after 10 seconds
      setTimeout(() => {
        if (
          connectedDevices.length > 0 &&
          liveData.heartRate === 0 &&
          liveData.power === 0 &&
          liveData.speed === 0
        ) {
          Alert.alert(
            "No Data",
            "Connected but no live data received. Check your sensors.",
            [{ text: "OK" }]
          );
        }
      }, 10000);
    } catch (error) {
      console.error("Failed to start monitoring:", error);
    }
  };

  // Parse heart rate data from Bluetooth characteristic
  const parseHeartRateData = (data: any): number => {
    try {
      if (!data || data.length < 2) return 0;
      const bytes = Buffer.from(data, "base64");
      const flags = bytes[0];
      let heartRate = 0;

      if (flags & 0x01) {
        heartRate = bytes[1] | (bytes[2] << 8);
      } else {
        heartRate = bytes[1];
      }

      return heartRate > 0 && heartRate < 300 ? heartRate : 0;
    } catch (error) {
      console.error("Heart rate parsing error:", error);
      return 0;
    }
  };

  // Parse speed and cadence data from Bluetooth characteristic
  const parseSpeedCadenceData = (
    data: any
  ): { speed: number; cadence: number } => {
    try {
      if (!data) return { speed: 0, cadence: 0 };
      const bytes = Buffer.from(data, "base64");
      if (IS_TEST_LOGGING_ENABLED)
        console.log("Speed/cadence raw bytes:", Array.from(bytes));

      if (bytes.length < 1) return { speed: 0, cadence: 0 };
      const flags = bytes[0];

      let speed = 0;
      let cadence = 0;

      // Check if wheel data is present (bit 0)
      if (flags & 0x01 && bytes.length >= 7) {
        const wheelRevolutions =
          bytes[1] | (bytes[2] << 8) | (bytes[3] << 16) | (bytes[4] << 24);
        const lastWheelEventTime = bytes[5] | (bytes[6] << 8);
        if (IS_TEST_LOGGING_ENABLED)
          console.log("Wheel data:", { wheelRevolutions, lastWheelEventTime });

        if (lastWheelEventTime > 0) {
          const wheelCircumference = 2.1; // meters
          const timeInSeconds = lastWheelEventTime / 1024;
          speed = (wheelRevolutions * wheelCircumference * 3.6) / timeInSeconds;
        }
      }

      // Check if crank data is present (bit 1)
      if (flags & 0x02 && bytes.length >= 11) {
        const crankRevolutions = bytes[7] | (bytes[8] << 8);
        const lastCrankEventTime = bytes[9] | (bytes[10] << 8);
        if (IS_TEST_LOGGING_ENABLED)
          console.log("Crank data:", { crankRevolutions, lastCrankEventTime });

        if (lastCrankEventTime > 0) {
          const timeInSeconds = lastCrankEventTime / 1024;
          cadence = (crankRevolutions * 60) / timeInSeconds;
        }
      }

      // For cadence-only sensors, try alternative parsing
      if (cadence === 0 && bytes.length >= 3) {
        // Try different parsing methods for cadence
        const possibleCadence1 = bytes[1] | (bytes[2] << 8);
        const possibleCadence2 = bytes[2];
        const possibleCadence3 = bytes[1];

        if (IS_TEST_LOGGING_ENABLED)
          console.log("Trying alternative cadence parsing:", {
            bytes: Array.from(bytes),
            method1: possibleCadence1,
            method2: possibleCadence2,
            method3: possibleCadence3,
          });

        if (possibleCadence1 > 0 && possibleCadence1 < 300) {
          cadence = possibleCadence1;
        } else if (possibleCadence2 > 0 && possibleCadence2 < 300) {
          cadence = possibleCadence2;
        } else if (possibleCadence3 > 0 && possibleCadence3 < 300) {
          cadence = possibleCadence3;
        }

        if (cadence > 0) {
          if (IS_TEST_LOGGING_ENABLED)
            console.log("Alternative cadence parsing successful:", cadence);
        }
      }

      if (IS_TEST_LOGGING_ENABLED)
        console.log("Parsed speed/cadence:", { speed, cadence });
      return {
        speed: speed > 0 && speed < 200 ? speed : 0,
        cadence: cadence > 0 && cadence < 300 ? cadence : 0,
      };
    } catch (error) {
      console.error("Speed/cadence parsing error:", error);
      return { speed: 0, cadence: 0 };
    }
  };

  // Parse power data from Bluetooth characteristic
  const parsePowerData = (data: any): number => {
    try {
      if (!data || data.length < 4) return 0;
      const bytes = Buffer.from(data, "base64");
      const power = bytes[0] | (bytes[1] << 8);
      return power > 0 && power < 2000 ? power : 0;
    } catch (error) {
      return 0;
    }
  };

  // Parse battery data from Bluetooth characteristic
  const parseBatteryData = (data: any): number => {
    try {
      if (!data || data.length < 1) return 0;
      const bytes = Buffer.from(data, "base64");
      return bytes[0];
    } catch (error) {
      return 0;
    }
  };

  // Format time duration from seconds to HH:MM:SS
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

  // Format GPS coordinates
  const formatGPS = (lat: number, lng: number): string => {
    if (lat === 0 && lng === 0) return "No GPS";
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  };

  const closeDeviceModal = () => {
    setShowDeviceModal(false);
    if (isScanning) {
      stopScan();
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <LiveSessionHeader
        sessionTitle="Hill Climb Interval" // to be fetched from firestore later (session info)
        trackingStatus="connected"
      />

      {/* Dropdown */}
      <View style={{ marginTop: 6, marginBottom: 16 }}>
        <AthleteSelect
          athletes={athletes}
          value={athleteId}
          onChange={setAthleteId}
          open={athleteOpen}
          setOpen={setAthleteOpen}
          placeholder="Select athlete"
        />
      </View>

      <Text style={styles.title}>Live Tracking</Text>

      {connectedDevices.length > 0 ? (
        <View style={styles.connectedContainer}>
          <View style={styles.connectedHeader}>
            <Text style={styles.connectedTitle}>
              Connected Devices ({connectedDevices.length})
            </Text>
            <View style={styles.headerButtons}>
              <TouchableOpacity
                style={styles.addButton}
                onPress={addMoreSensors}
              >
                <Text style={styles.addButtonText}>+ Add Sensor</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.disconnectButton}
                onPress={disconnectAllDevices}
              >
                <Text style={styles.disconnectButtonText}>Disconnect All</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Simple connected devices list */}
          <View style={styles.devicesList}>
            {connectedDevices.map((device) => (
              <View key={device.id} style={styles.deviceItem}>
                <Text style={styles.deviceName}>{device.name}</Text>
                <TouchableOpacity
                  style={styles.disconnectBtn}
                  onPress={() => disconnectDevice(device)}
                >
                  <Text style={styles.disconnectBtnText}>Disconnect</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>

          <View style={styles.dataGrid}>
            <View style={styles.dataRow}>
              <View style={styles.dataItem}>
                <Text style={styles.dataLabel}>Heart Rate</Text>
                <Text style={styles.dataValue}>{liveData.heartRate} bpm</Text>
              </View>
              <View style={styles.dataItem}>
                <Text style={styles.dataLabel}>Speed</Text>
                <Text style={styles.dataValue}>
                  {liveData.speed.toFixed(1)} km/h
                </Text>
              </View>
            </View>
            <View style={styles.dataRow}>
              <View style={styles.dataItem}>
                <Text style={styles.dataLabel}>Power</Text>
                <Text style={styles.dataValue}>{liveData.power} W</Text>
              </View>
              <View style={styles.dataItem}>
                <Text style={styles.dataLabel}>Cadence</Text>
                <Text style={styles.dataValue}>{liveData.cadence} rpm</Text>
              </View>
            </View>
            <View style={styles.dataRow}>
              <View style={styles.dataItem}>
                <Text style={styles.dataLabel}>Time</Text>
                <Text style={styles.dataValue}>
                  {formatTimeDuration(liveData.timeDuration)}
                </Text>
              </View>
              <View style={styles.dataItem}>
                <Text style={styles.dataLabel}>Devices</Text>
                <Text style={styles.dataValue}>{connectedDevices.length}</Text>
              </View>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, isScanning && styles.scanningButton]}
            onPress={scanForDevices}
          >
            <Text style={styles.buttonText}>
              {isScanning ? "Stop Scanning" : "Scan for Devices"}
            </Text>
          </TouchableOpacity>

          <Text style={styles.emptyText}>
            {isScanning
              ? "Scanning for Bluetooth devices..."
              : 'No devices found. Tap "Scan for Devices" to start.'}
          </Text>
        </View>
      )}

      {/* Device Selection Modal */}
      <Modal
        visible={showDeviceModal}
        animationType="slide"
        transparent={true}
        onRequestClose={closeDeviceModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Device to Connect</Text>
              <TouchableOpacity
                onPress={closeDeviceModal}
                style={styles.closeButton}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalContent}>
              <Text style={styles.scanStatusText}>
                {isScanning
                  ? "Scanning for Bluetooth devices..."
                  : "Scan completed"}
              </Text>
              <Text style={styles.deviceCountText}>
                Found {devices.length} device{devices.length !== 1 ? "s" : ""}
              </Text>

              {devices.length > 0 ? (
                <ScrollView style={styles.modalDeviceList}>
                  {devices.map((device) => (
                    <TouchableOpacity
                      key={device.id}
                      style={styles.modalDeviceItem}
                      onPress={() => connectToDevice(device)}
                    >
                      <View style={styles.modalDeviceInfo}>
                        <Text style={styles.modalDeviceName}>
                          {device.name || "Unknown Device"}
                        </Text>
                        <Text style={styles.modalDeviceId}>
                          ID: {device.id}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.modalConnectButton}
                        onPress={() => connectToDevice(device)}
                      >
                        <Text style={styles.modalConnectButtonText}>
                          Connect
                        </Text>
                      </TouchableOpacity>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              ) : (
                <Text style={styles.noDevicesText}>
                  No devices found. Make sure your device is discoverable.
                </Text>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 30,
    color: "#333",
  },
  connectedContainer: {
    flex: 1,
  },
  connectedHeader: {
    marginBottom: 20,
    padding: 15,
    backgroundColor: "#e8f5e8",
    borderRadius: 10,
  },
  headerButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },
  addButton: {
    backgroundColor: "#4caf50",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
  },
  addButtonText: {
    color: "white",
    fontWeight: "600",
  },
  connectedTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2e7d32",
    flex: 1,
  },
  disconnectButton: {
    backgroundColor: "#f44336",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
  },
  disconnectButtonText: {
    color: "white",
    fontWeight: "600",
  },
  dataGrid: {
    flex: 1,
    marginTop: 10,
  },
  dataRow: {
    flexDirection: "row",
    marginBottom: 15,
  },
  dataItem: {
    flex: 1,
    backgroundColor: "white",
    padding: 15,
    marginHorizontal: 5,
    borderRadius: 10,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  dataLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 5,
  },
  dataValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  buttonContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  button: {
    backgroundColor: "#2196f3",
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  scanningButton: {
    backgroundColor: "#ff9800",
  },
  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  emptyText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    backgroundColor: "white",
    borderRadius: 15,
    width: "90%",
    maxHeight: "80%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  closeButton: {
    padding: 5,
  },
  closeButtonText: {
    fontSize: 20,
    color: "#666",
  },
  modalContent: {
    padding: 20,
  },
  scanStatusText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 5,
  },
  deviceCountText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    textAlign: "center",
    marginBottom: 20,
  },
  modalDeviceList: {
    maxHeight: 300,
  },
  modalDeviceItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    backgroundColor: "#f8f8f8",
    borderRadius: 10,
    marginBottom: 10,
  },
  modalDeviceInfo: {
    flex: 1,
  },
  modalDeviceName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 5,
  },
  modalDeviceId: {
    fontSize: 12,
    color: "#666",
  },
  modalConnectButton: {
    backgroundColor: "#4caf50",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
  },
  modalConnectButtonText: {
    color: "white",
    fontWeight: "600",
  },
  noDevicesText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    fontStyle: "italic",
  },
  devicesList: {
    marginBottom: 20,
  },
  deviceItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "white",
    padding: 15,
    marginBottom: 10,
    borderRadius: 10,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  disconnectBtn: {
    backgroundColor: "#f44336",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
  },
  disconnectBtnText: {
    color: "white",
    fontWeight: "600",
  },
});

export default Livetracking;
