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
import { Buffer } from "buffer";

const Livetracking = () => {
  const bleManagerRef = useRef(new BleManager());
  const [devices, setDevices] = useState<any[]>([]);
  const [connectedDevice, setConnectedDevice] = useState<any | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [showDeviceModal, setShowDeviceModal] = useState(false);


  // Data from connected device
  const [deviceData, setDeviceData] = useState({
    heartRate: 0,
    cadence: 0,
    power: 0,
    speed: 0,
    distance: 0,
    calories: 0,
    battery: 0,
    signalStrength: 0,
    timeDuration: 0,
    gpsLatitude: 0,
    gpsLongitude: 0,
    gpsAccuracy: 0,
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

          const granted = await PermissionsAndroid.requestMultiple(permissionsToRequest);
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

  const scanForDevices = () => {
    if (isScanning) {
      stopScan();
      return;
    }

    setDevices([]);
    setIsScanning(true);
    setShowDeviceModal(true);

    bleManagerRef.current.startDeviceScan(null, null, (error: any, device: any) => {
      if (error) {
        setIsScanning(false);
        return;
      }
      
      if (device && device.name) {
        setDevices((prevDevices: any[]) => {
          const exists = prevDevices.some(d => d.id === device.id);
          if (!exists) {
            return [...prevDevices, device];
          }
          return prevDevices;
        });
      }
    });
  };

  const stopScan = () => {
    bleManagerRef.current.stopDeviceScan();
    setIsScanning(false);
  };

  const connectToDevice = async (device: any) => {
    try {
      await device.connect();
      setConnectedDevice(device);
      setShowDeviceModal(false);
      await startDeviceMonitoring(device);
    } catch (error) {
      console.error("Failed to connect to device:", error);
    }
  };

  const disconnectDevice = async () => {
    if (connectedDevice) {
      try {
        // Clear monitoring intervals
        if ((connectedDevice as any).timeInterval) {
          clearInterval((connectedDevice as any).timeInterval);
        }
        
        await connectedDevice.cancelConnection();
        setConnectedDevice(null);
        setDeviceData({
          heartRate: 0,
          cadence: 0,
          power: 0,
          speed: 0,
          distance: 0,
          calories: 0,
          battery: 0,
          signalStrength: 0,
          timeDuration: 0,
          gpsLatitude: 0,
          gpsLongitude: 0,
          gpsAccuracy: 0,
        });
      } catch (error) {
        console.error("Failed to disconnect:", error);
      }
    }
  };

  const startDeviceMonitoring = async (device: any) => {
    try {
      console.log("Starting device monitoring for:", device.name);
      await device.discoverAllServicesAndCharacteristics();
      
      // Get all available services
      const services = await device.services();
      console.log("Available services:", services.map((s: any) => s.uuid));
      

      const WAHOO_ELEMENT_BOLT_UUID = '84597096-390E-5945-4858-66BC0936FFAF';
      const WAHOO_ELEMENT_BOLT_Characteristic = 'A026EE06-0A7D-4AB3-97FA-F1500F9FEB8B'
      const HEART_RATE_SERVICE = '0000180D-0000-1000-8000-00805F9B34FB';
      const CYCLING_SPEED_CADENCE_SERVICE = '00001816-0000-1000-8000-00805F9B34FB';
      const CYCLING_POWER_SERVICE = '00001818-0000-1000-8000-00805F9B34FB';
      const BATTERY_SERVICE = '0000180F-0000-1000-8000-00805F9B34FB';
      const DEVICE_INFORMATION_SERVICE = '0000180A-0000-1000-8000-00805F9B34FB';
      
      // Standard Bluetooth SIG Characteristic UUIDs
      const HEART_RATE_CHARACTERISTIC = '00002A37-0000-1000-8000-00805F9B34FB';
      const CYCLING_SPEED_CADENCE_CHARACTERISTIC = '00002A5B-0000-1000-8000-00805F9B34FB';
      const CYCLING_POWER_CHARACTERISTIC = '00002A63-0000-1000-8000-00805F9B34FB';
      const BATTERY_CHARACTERISTIC = '00002A19-0000-1000-8000-00805F9B34FB';

      // Find and monitor heart rate
      try {
        for (const service of services) {
          if (service.uuid.toLowerCase().includes('180d') || service.uuid === HEART_RATE_SERVICE) {
            console.log("Found heart rate service:", service.uuid);
            const characteristics = await service.characteristics();
            console.log("Heart rate characteristics:", characteristics.map((c: any) => c.uuid));
            
            for (const char of characteristics) {
              if (char.uuid.toLowerCase().includes('2a37') || char.uuid === HEART_RATE_CHARACTERISTIC) {
                console.log("Setting up heart rate monitoring on characteristic:", char.uuid);
                char.monitor((error: any, characteristic: any) => {
                  if (error) {
                    console.log("Heart rate monitoring error:", error);
                    return;
                  }
                  if (characteristic && characteristic.value) {
                    const heartRate = parseHeartRateData(characteristic.value);
                    console.log("Real heart rate data received:", heartRate);
                    setDeviceData((prev) => ({ ...prev, heartRate }));
                  }
                });
              }
            }
          }
        }
      } catch (error) {
        console.log("Heart rate service not available:", error);
      }

      // Find and monitor cycling speed and cadence
      try {
        for (const service of services) {
          if (service.uuid.toLowerCase().includes('1816') || service.uuid === CYCLING_SPEED_CADENCE_SERVICE) {
            console.log("Found speed/cadence service:", service.uuid);
            const characteristics = await service.characteristics();
            console.log("Speed/cadence characteristics:", characteristics.map((c: any) => c.uuid));
            
            for (const char of characteristics) {
              if (char.uuid.toLowerCase().includes('2a5b') || char.uuid === CYCLING_SPEED_CADENCE_CHARACTERISTIC) {
                console.log("Setting up speed/cadence monitoring on characteristic:", char.uuid);
                char.monitor((error: any, characteristic: any) => {
                  if (error) {
                    console.log("Speed/cadence monitoring error:", error);
                    return;
                  }
                  if (characteristic && characteristic.value) {
                    const { speed, cadence } = parseSpeedCadenceData(characteristic.value);
                    console.log("Real speed/cadence data received:", { speed, cadence });
                    setDeviceData((prev) => ({
                      ...prev,
                      speed: speed > 0 ? speed : prev.speed,
                      cadence: cadence > 0 ? cadence : prev.cadence,
                      distance: prev.distance + (speed > 0 ? speed / 3600 : 0)
                    }));
                  }
                });
              }
            }
          }
        }
      } catch (error) {
        console.log("Speed/cadence service not available:", error);
      }

      // Find and monitor cycling power
      try {
        for (const service of services) {
          if (service.uuid.toLowerCase().includes('1818') || service.uuid === CYCLING_POWER_SERVICE) {
            console.log("Found power service:", service.uuid);
            const characteristics = await service.characteristics();
            console.log("Power characteristics:", characteristics.map((c: any) => c.uuid));
            
            for (const char of characteristics) {
              if (char.uuid.toLowerCase().includes('2a63') || char.uuid === CYCLING_POWER_CHARACTERISTIC) {
                console.log("Setting up power monitoring on characteristic:", char.uuid);
                char.monitor((error: any, characteristic: any) => {
                  if (error) {
                    console.log("Power monitoring error:", error);
                    return;
                  }
                  if (characteristic && characteristic.value) {
                    const power = parsePowerData(characteristic.value);
                    console.log("Real power data received:", power);
                    setDeviceData((prev) => ({ ...prev, power }));
                  }
                });
              }
            }
          }
        }
      } catch (error) {
        console.log("Power service not available:", error);
      }

      // Find and monitor battery
      try {
        for (const service of services) {
          if (service.uuid.toLowerCase().includes('180f') || service.uuid === BATTERY_SERVICE) {
            console.log("Found battery service:", service.uuid);
            const characteristics = await service.characteristics();
            console.log("Battery characteristics:", characteristics.map((c: any) => c.uuid));

            for (const char of characteristics) {
              if (char.uuid.toLowerCase().includes('2a19') || char.uuid === BATTERY_CHARACTERISTIC) {
                console.log("Setting up battery monitoring on characteristic:", char.uuid);
                char.monitor((error: any, characteristic: any) => {
                  if (error) {
                    console.log("Battery monitoring error:", error);
                    return;
                  }
                  if (characteristic && characteristic.value) {
                    const battery = parseBatteryData(characteristic.value);
                    console.log("Real battery data received:", battery);
                    setDeviceData((prev) => ({ ...prev, battery }));
                  }
                });
              }
            }
          }
        }
      } catch (error) {
        console.log("Battery service not available:", error);
      }

      // Start time duration tracking (real time only)
      const startTime = Date.now();
      const timeInterval = setInterval(() => {
          const elapsed = Math.floor((Date.now() - startTime) / 1000);
          setDeviceData((prev) => ({
              ...prev,
              timeDuration: elapsed,
          }));
      }, 1000);

      (device as any).timeInterval = timeInterval;

      // Fallback: Try to monitor all characteristics for any data
      console.log("Setting up fallback monitoring for all characteristics...");
      for (const service of services) {
        try {
          const characteristics = await service.characteristics();
          for (const char of characteristics) {
            if (char.isNotifiable || char.isIndicatable) {
              console.log("Monitoring characteristic:", char.uuid, "in service:", service.uuid);
              char.monitor((error: any, characteristic: any) => {
                if (error) {
                  console.log("Fallback monitoring error for", char.uuid, ":", error);
                  return;
                }
                if (characteristic && characteristic.value) {
                  console.log("Fallback data received from", char.uuid, ":", characteristic.value);
                  // Try to parse as different data types
                  try {
                    const bytes = new Uint8Array(characteristic.value);
                    if (bytes.length > 0) {
                      console.log("Raw data bytes:", Array.from(bytes));
                    }
                  } catch (e) {
                    console.log("Could not parse raw data");
                  }
                }
              });
            }
          }
        } catch (error) {
          console.log("Error setting up fallback monitoring for service:", service.uuid, error);
        }
      }

      // Check if no real data is received after 10 seconds
      setTimeout(() => {
        if (connectedDevice && deviceData.heartRate === 0 && deviceData.power === 0 && deviceData.speed === 0) {
          Alert.alert(
            "No Live Data",
            "Connected to device but no live data is being received. Make sure your cycling computer is actively recording and has sensors connected.",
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
      const bytes = Buffer.from(data, "base64")
      const flags = bytes[0];
      let heartRate = 0;

      if (flags & 0x01) {
        heartRate = bytes[1] | (bytes[2] << 8);
      } else {
        heartRate = bytes[1];
      }

      return heartRate > 0 && heartRate < 300 ? heartRate : 0;
    } catch (error) {
      return 0;
    }
  };

  // Parse speed and cadence data from Bluetooth characteristic
  const parseSpeedCadenceData = (data: any): { speed: number; cadence: number } => {
    try {
      if (!data || data.length < 7) return { speed: 0, cadence: 0 };
      const bytes = Buffer.from(data, "base64");
      const flags = bytes[0];

      let speed = 0;
      let cadence = 0;

      if (flags & 0x01) {
        const wheelRevolutions = bytes[1] | (bytes[2] << 8) | (bytes[3] << 16) | (bytes[4] << 24);
        const lastWheelEventTime = bytes[5] | (bytes[6] << 8);
        speed = (wheelRevolutions * 2.1 * 3.6) / (lastWheelEventTime / 1024);
      }

      if (flags & 0x02) {
        const crankRevolutions = bytes[7] | (bytes[8] << 8);
        const lastCrankEventTime = bytes[9] | (bytes[10] << 8);
        cadence = (crankRevolutions * 60) / (lastCrankEventTime / 1024);
      }

      return {
        speed: speed > 0 && speed < 200 ? speed : 0,
        cadence: cadence > 0 && cadence < 300 ? cadence : 0
      };
    } catch (error) {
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
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    } else {
      return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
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
      <Text style={styles.title}>Live Tracking</Text>

      {connectedDevice ? (
        <View style={styles.connectedContainer}>
          <View style={styles.connectedHeader}>
            <Text style={styles.connectedTitle}>
               {connectedDevice.name}
            </Text>
            <TouchableOpacity
              style={styles.disconnectButton}
              onPress={disconnectDevice}
            >
              <Text style={styles.disconnectButtonText}>Disconnect</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.dataGrid}>
            <View style={styles.dataRow}>
              <View style={styles.dataItem}>
                <Text style={styles.dataLabel}>Heart Rate</Text>
                <Text style={styles.dataValue}>{deviceData.heartRate} bpm</Text>
              </View>
              <View style={styles.dataItem}>
                <Text style={styles.dataLabel}>Speed</Text>
                <Text style={styles.dataValue}>{deviceData.speed.toFixed(1)} km/h</Text>
              </View>
            </View>
            <View style={styles.dataRow}>
              <View style={styles.dataItem}>
                <Text style={styles.dataLabel}>Power</Text>
                <Text style={styles.dataValue}>{deviceData.power} W</Text>
              </View>
              <View style={styles.dataItem}>
                <Text style={styles.dataLabel}>Cadence</Text>
                <Text style={styles.dataValue}>{deviceData.cadence} rpm</Text>
              </View>
            </View>
            <View style={styles.dataRow}>
              <View style={styles.dataItem}>
                <Text style={styles.dataLabel}>Time</Text>
                <Text style={styles.dataValue}>{formatTimeDuration(deviceData.timeDuration)}</Text>
              </View>
              <View style={styles.dataItem}>
                <Text style={styles.dataLabel}>Battery</Text>
                <Text style={styles.dataValue}>{deviceData.battery}%</Text>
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
              <TouchableOpacity onPress={closeDeviceModal} style={styles.closeButton}>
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
                Found {devices.length} device{devices.length !== 1 ? 's' : ''}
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
                        <Text style={styles.modalConnectButtonText}>Connect</Text>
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    padding: 15,
    backgroundColor: "#e8f5e8",
    borderRadius: 10,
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
});

export default Livetracking;