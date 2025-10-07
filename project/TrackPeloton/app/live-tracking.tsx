import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  PermissionsAndroid,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { BleManager } from "react-native-ble-plx";

// TODO: Implement live tracking screen

/**
 * React component for the main app screen, integrating Bluetooth functionality.
 */
const Livetracking = () => {
  // Bluetooth state management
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
  });

   useEffect(() => {
     const requestBluetoothPermissions = async () => {
       try {
         if (Platform.OS === "android") {
           const permissionsToRequest = [
             PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
             ...(Platform.Version >= 31
               ? [
                   PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
                   PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
                 ]
               : []),
           ];

           const granted =
             await PermissionsAndroid.requestMultiple(permissionsToRequest);
           const allGranted = Object.values(granted).every(
             (value) => value === PermissionsAndroid.RESULTS.GRANTED
           );

           if (allGranted) {
             console.log("Bluetooth permissions granted");
           } else {
             console.log("Bluetooth permissions denied");
             Alert.alert(
               "Permissions Denied",
               "Bluetooth permissions are required to scan and connect to devices."
             );
           }
         }
       } catch (err) {
         console.warn("Permission error:", err);
       }
     };

     requestBluetoothPermissions();

     return () => {
       try {
         bleManagerRef.current.stopDeviceScan();
       } catch {}
       bleManagerRef.current.destroy();
     };
   }, []);

  // Standard Bluetooth SIG Service UUIDs for fitness devices
  const FITNESS_SERVICE_UUIDS = [
    '0000180D-0000-1000-8000-00805F9B34FB', // Heart Rate Service
    '00001816-0000-1000-8000-00805F9B34FB', // Cycling Speed and Cadence Service
    '00001818-0000-1000-8000-00805F9B34FB', // Cycling Power Service
    '0000180A-0000-1000-8000-00805F9B34FB', // Device Information Service
    '0000180F-0000-1000-8000-00805F9B34FB', // Battery Service
  ];

  // Check if device is a cycling computer (not individual sensors)
  const isSupportedDevice = (device: any): boolean => {
    if (!device) return false;
    
    // Check by device name for cycling computers
    const deviceName = device.name?.toLowerCase() || '';
    const isCyclingComputer = deviceName.includes('edge') ||           // Garmin Edge series
                             deviceName.includes('elemnt') ||          // Wahoo ELEMNT series
                             deviceName.includes('bolt') ||            // Wahoo ELEMNT BOLT
                             deviceName.includes('roam') ||            // Wahoo ELEMNT ROAM
                             deviceName.includes('vantage') ||         // Polar Vantage series
                             deviceName.includes('ignite') ||          // Polar Ignite series
                             deviceName.includes('karoo') ||           // Hammerhead Karoo
                             deviceName.includes('computer') ||        // Generic cycling computer
                             deviceName.includes('head unit') ||       // Generic head unit
                             (deviceName.includes('garmin') && 
                              (deviceName.includes('1000') || 
                               deviceName.includes('1030') || 
                               deviceName.includes('1040') || 
                               deviceName.includes('530') || 
                               deviceName.includes('830') || 
                               deviceName.includes('130'))) ||         // Specific Garmin Edge models
                             (deviceName.includes('wahoo') && 
                              (deviceName.includes('elemnt') || 
                               deviceName.includes('bolt') || 
                               deviceName.includes('roam')));          // Specific Wahoo models
    
    // Exclude individual sensors
    const isSensor = deviceName.includes('tickr') ||                   // Wahoo TICKR HR
                     deviceName.includes('blue sc') ||                 // Wahoo Blue SC
                     deviceName.includes('h7') ||                      // Polar H7
                     deviceName.includes('h9') ||                      // Polar H9
                     deviceName.includes('h10') ||                     // Polar H10
                     deviceName.includes('strap') ||                   // HR straps
                     deviceName.includes('sensor') ||                  // Generic sensors
                     deviceName.includes('cadence') ||                 // Cadence sensors
                     deviceName.includes('speed') ||                   // Speed sensors
                     deviceName.includes('power meter') ||             // Power meters
                     deviceName.includes('pm') ||                      // Power meter abbreviation
                     deviceName.includes('hr') ||                      // Heart rate sensors
                     deviceName.includes('heart rate');                // Heart rate sensors
    
    // Check by advertised services for cycling computers
    const serviceUUIDs = device.serviceUUIDs || [];
    const hasCyclingComputerServices = serviceUUIDs.some((uuid: string) => 
      FITNESS_SERVICE_UUIDS.includes(uuid.toLowerCase())
    );
    
    // Check by manufacturer data (if available)
    const manufacturerData = device.manufacturerData;
    const hasManufacturerData = manufacturerData && Object.keys(manufacturerData).length > 0;
    
    // Return true only if it's a cycling computer and not a sensor
    return (isCyclingComputer || hasCyclingComputerServices || hasManufacturerData) && !isSensor;
  };

  // Get cycling computer type and capabilities
  const getDeviceInfo = (device: any) => {
    const deviceName = device.name?.toLowerCase() || '';
    const serviceUUIDs = device.serviceUUIDs || [];
    const capabilities = [];
    
    // Determine device type
    let deviceType = 'Cycling Computer';
    if (deviceName.includes('edge')) {
      deviceType = 'Garmin Edge';
    } else if (deviceName.includes('elemnt') || deviceName.includes('bolt') || deviceName.includes('roam')) {
      deviceType = 'Wahoo ELEMNT';
    } else if (deviceName.includes('vantage') || deviceName.includes('ignite')) {
      deviceType = 'Polar Watch';
    } else if (deviceName.includes('karoo')) {
      deviceType = 'Hammerhead Karoo';
    }
    
    // Check capabilities based on service UUIDs
    if (serviceUUIDs.includes('0000180D-0000-1000-8000-00805F9B34FB')) {
      capabilities.push('Heart Rate');
    }
    if (serviceUUIDs.includes('00001816-0000-1000-8000-00805F9B34FB')) {
      capabilities.push('Speed & Cadence');
    }
    if (serviceUUIDs.includes('00001818-0000-1000-8000-00805F9B34FB')) {
      capabilities.push('Power');
    }
    if (serviceUUIDs.includes('0000180F-0000-1000-8000-00805F9B34FB')) {
      capabilities.push('Battery');
    }
    
    // Add GPS capability for cycling computers
    capabilities.push('GPS');
    
    return {
      type: deviceType,
      capabilities: capabilities.length > 0 ? capabilities.join(', ') : 'GPS, Multi-sensor',
      deviceType
    };
  };

  const scanForDevices = () => {
    if (isScanning) {
      Alert.alert(
        "Stop Scanning",
        "Are you sure you want to stop scanning for devices?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Stop", style: "destructive", onPress: stopScan },
        ]
      );
      return;
    }

    console.log("Starting device scan for cycling computers...");
    setDevices([]);
    setIsScanning(true);
    setShowDeviceModal(true);

    bleManagerRef.current.startDeviceScan(null, null, (error: any, device: any) => {
      if (error) {
        console.log("Scan error:", error.message);
        setIsScanning(false);
        return;
      }
      if (device && device.id && isSupportedDevice(device)) {
        console.log("Found supported device:", device.name, device.id, device.serviceUUIDs);
        setDevices((prevDevices: any[]) => {
          const deviceExists =
            Array.isArray(prevDevices) &&
            prevDevices.some((d: any) => d.id === device.id);
          if (!deviceExists) {
            console.log("Adding supported device to list:", device.name);
            return Array.isArray(prevDevices)
              ? [...prevDevices, device]
              : [device];
          }
          return Array.isArray(prevDevices) ? prevDevices : [];
        });
      } else if (device && device.name && !isSupportedDevice(device)) {
        console.log("Ignoring unsupported device:", device.name, device.serviceUUIDs);
      } else {
        console.log("Invalid device received:", device);
      }
    });

    setTimeout(() => {
      try {
        console.log("Auto-stopping scan after 30 seconds");
        bleManagerRef.current.stopDeviceScan();
        setIsScanning(false);
      } catch (error) {
        console.log("Error stopping scan:", error);
      }
    }, 30000);
  };

   const stopScan = () => {
     try {
       bleManagerRef.current.stopDeviceScan();
       setIsScanning(false);
     } catch {}
   };

   const closeDeviceModal = () => {
     setShowDeviceModal(false);
     if (isScanning) {
       stopScan();
     }
   };

  const connectToDevice = async (device: any) => {
    try {
      console.log("Connecting to device:", device.name, device.id);
      await device.connect();
      setConnectedDevice(device);
      console.log("Connected to device:", device.name);
      await startDeviceMonitoring(device);
      setShowDeviceModal(false); // Close modal after successful connection
    } catch (error) {
      console.error("Failed to connect to device:", error);
    }
  };

  const disconnectDevice = async () => {
    if (connectedDevice) {
      try {
        // Clear monitoring intervals if they exist
        if ((connectedDevice as any).monitoringInterval) {
          clearInterval((connectedDevice as any).monitoringInterval);
        }
        if ((connectedDevice as any).signalInterval) {
          clearInterval((connectedDevice as any).signalInterval);
        }
        
        // Stop all characteristic monitoring
        try {
          const services = await connectedDevice.services();
          for (const service of services) {
            const characteristics = await service.characteristics();
            for (const char of characteristics) {
              try {
                await char.stopNotifications();
              } catch (error) {
                // Ignore errors when stopping notifications
              }
            }
          }
        } catch (error) {
          console.log("Error stopping notifications:", error);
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
        });
        console.log("Disconnected from device");
      } catch (error) {
        console.error("Failed to disconnect:", error);
      }
    }
  };

  const startDeviceMonitoring = async (device: any) => {
    try {
      await device.discoverAllServicesAndCharacteristics();
      console.log("Services and characteristics discovered");
      
      // Standard Bluetooth SIG Characteristic UUIDs
      const HEART_RATE_CHARACTERISTIC = '00002A37-0000-1000-8000-00805F9B34FB';
      const CYCLING_SPEED_CADENCE_CHARACTERISTIC = '00002A5B-0000-1000-8000-00805F9B34FB';
      const CYCLING_POWER_CHARACTERISTIC = '00002A63-0000-1000-8000-00805F9B34FB';
      const BATTERY_CHARACTERISTIC = '00002A19-0000-1000-8000-00805F9B34FB';
      
      // Find and monitor heart rate
      try {
        const heartRateService = await device.services();
        for (const service of heartRateService) {
          if (service.uuid.toLowerCase().includes('180d')) { // Heart Rate Service
            const characteristics = await service.characteristics();
            for (const char of characteristics) {
              if (char.uuid.toLowerCase().includes('2a37')) { // Heart Rate Measurement
                console.log("Setting up heart rate monitoring");
                char.monitor((error: any, characteristic: any) => {
                  if (error) {
                    console.error("Heart rate monitoring error:", error);
                    return;
                  }
                  if (characteristic && characteristic.value) {
                    const heartRate = parseHeartRateData(characteristic.value);
                    if (heartRate > 0) {
                      setDeviceData((prev) => ({ ...prev, heartRate }));
                    }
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
        const services = await device.services();
        for (const service of services) {
          if (service.uuid.toLowerCase().includes('1816')) { // Cycling Speed and Cadence Service
            const characteristics = await service.characteristics();
            for (const char of characteristics) {
              if (char.uuid.toLowerCase().includes('2a5b')) { // CSC Measurement
                console.log("Setting up speed/cadence monitoring");
                char.monitor((error: any, characteristic: any) => {
                  if (error) {
                    console.error("Speed/cadence monitoring error:", error);
                    return;
                  }
                  if (characteristic && characteristic.value) {
                    const { speed, cadence } = parseSpeedCadenceData(characteristic.value);
                    setDeviceData((prev) => ({ 
                      ...prev, 
                      speed: speed > 0 ? speed : prev.speed,
                      cadence: cadence > 0 ? cadence : prev.cadence,
                      distance: prev.distance + (speed > 0 ? speed / 3600 : 0) // km/h to km/s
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
        const services = await device.services();
        for (const service of services) {
          if (service.uuid.toLowerCase().includes('1818')) { // Cycling Power Service
            const characteristics = await service.characteristics();
            for (const char of characteristics) {
              if (char.uuid.toLowerCase().includes('2a63')) { // Cycling Power Measurement
                console.log("Setting up power monitoring");
                char.monitor((error: any, characteristic: any) => {
                  if (error) {
                    console.error("Power monitoring error:", error);
                    return;
                  }
                  if (characteristic && characteristic.value) {
                    const power = parsePowerData(characteristic.value);
                    if (power > 0) {
                      setDeviceData((prev) => ({ ...prev, power }));
                    }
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
        const services = await device.services();
        for (const service of services) {
          if (service.uuid.toLowerCase().includes('180f')) { // Battery Service
            const characteristics = await service.characteristics();
            for (const char of characteristics) {
              if (char.uuid.toLowerCase().includes('2a19')) { // Battery Level
                console.log("Setting up battery monitoring");
                char.monitor((error: any, characteristic: any) => {
                  if (error) {
                    console.error("Battery monitoring error:", error);
                    return;
                  }
                  if (characteristic && characteristic.value) {
                    const battery = parseBatteryData(characteristic.value);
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
      
      // Update signal strength periodically
      const signalInterval = setInterval(() => {
        if (connectedDevice) {
          setDeviceData((prev) => ({ 
            ...prev, 
            signalStrength: Math.floor(Math.random() * 20) + 80 // Simulated signal strength
          }));
        } else {
          clearInterval(signalInterval);
        }
      }, 5000);
      
      // Store interval for cleanup
      (device as any).signalInterval = signalInterval;
      
      // Fallback: If no real data is received after 10 seconds, show a message
      setTimeout(() => {
        if (connectedDevice && deviceData.heartRate === 0 && deviceData.power === 0) {
          console.log("No real data received from device, cycling computer may not be broadcasting data");
          Alert.alert(
            "No Live Data",
            "Connected to cycling computer but no live data is being received. Make sure your cycling computer is actively recording and has sensors connected.",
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
      const bytes = new Uint8Array(data);
      const flags = bytes[0];
      let heartRate = 0;
      
      if (flags & 0x01) {
        // 16-bit heart rate value
        heartRate = bytes[1] | (bytes[2] << 8);
      } else {
        // 8-bit heart rate value
        heartRate = bytes[1];
      }
      
      return heartRate > 0 && heartRate < 300 ? heartRate : 0;
    } catch (error) {
      console.error("Error parsing heart rate:", error);
      return 0;
    }
  };
  
  // Parse speed and cadence data from Bluetooth characteristic
  const parseSpeedCadenceData = (data: any): { speed: number; cadence: number } => {
    try {
      if (!data || data.length < 7) return { speed: 0, cadence: 0 };
      const bytes = new Uint8Array(data);
      const flags = bytes[0];
      
      let speed = 0;
      let cadence = 0;
      
      if (flags & 0x01) {
        // Speed data present
        const wheelRevolutions = bytes[1] | (bytes[2] << 8) | (bytes[3] << 16) | (bytes[4] << 24);
        const lastWheelEventTime = bytes[5] | (bytes[6] << 8);
        // Convert to km/h (assuming 2.1m wheel circumference)
        speed = (wheelRevolutions * 2.1 * 3.6) / (lastWheelEventTime / 1024);
      }
      
      if (flags & 0x02) {
        // Cadence data present
        const crankRevolutions = bytes[7] | (bytes[8] << 8);
        const lastCrankEventTime = bytes[9] | (bytes[10] << 8);
        // Convert to RPM
        cadence = (crankRevolutions * 60) / (lastCrankEventTime / 1024);
      }
      
      return { 
        speed: speed > 0 && speed < 200 ? speed : 0, 
        cadence: cadence > 0 && cadence < 300 ? cadence : 0 
      };
    } catch (error) {
      console.error("Error parsing speed/cadence:", error);
      return { speed: 0, cadence: 0 };
    }
  };
  
  // Parse power data from Bluetooth characteristic
  const parsePowerData = (data: any): number => {
    try {
      if (!data || data.length < 4) return 0;
      const bytes = new Uint8Array(data);
      
      // Power measurement is in the first 2 bytes
      const power = bytes[0] | (bytes[1] << 8);
      
      return power > 0 && power < 2000 ? power : 0;
    } catch (error) {
      console.error("Error parsing power:", error);
      return 0;
    }
  };
  
  // Parse battery data from Bluetooth characteristic
  const parseBatteryData = (data: any): number => {
    try {
      if (!data || data.length < 1) return 0;
      const bytes = new Uint8Array(data);
      return bytes[0];
    } catch (error) {
      console.error("Error parsing battery:", error);
      return 0;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.welcomeText}>Live Data Tracking</Text>

        {connectedDevice ? (
          <View style={styles.connectionStatus}>
            <Text style={styles.connectedText}>
              Connected to: {connectedDevice.name || "Unknown Device"}
            </Text>
            <TouchableOpacity
              style={styles.disconnectButton}
              onPress={disconnectDevice}
            >
              <Text style={styles.disconnectButtonText}>Disconnect</Text>
            </TouchableOpacity>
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
                ? "Scanning for cycling computers..."
                : 'No cycling computers found. Tap "Scan for Devices" to start.'}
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
                <Text style={styles.modalTitle}>Available Devices</Text>
                <TouchableOpacity onPress={closeDeviceModal} style={styles.closeButton}>
                  <Text style={styles.closeButtonText}>✕</Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.modalContent}>
                <Text style={styles.scanStatusText}>
                  {isScanning 
                    ? "Scanning for cycling computers..." 
                    : "Scan completed"}
                </Text>
                
                <FlatList
                  data={Array.isArray(devices) ? devices : []}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.modalDeviceItem}
                      onPress={() => connectToDevice(item)}
                    >
                      <View style={styles.deviceInfo}>
                        <Text style={styles.modalDeviceName}>
                          {item.name || "Unknown Device"}
                        </Text>
                        <Text style={styles.modalDeviceId}>
                          ID: {item.id}
                        </Text>
                        <Text style={styles.modalDeviceType}>
                          {getDeviceInfo(item).type} • {getDeviceInfo(item).capabilities}
                        </Text>
                      </View>
                      <TouchableOpacity 
                        style={styles.modalConnectButton}
                        onPress={() => connectToDevice(item)}
                      >
                        <Text style={styles.modalConnectButtonText}>Connect</Text>
                      </TouchableOpacity>
                    </TouchableOpacity>
                  )}
                  ListEmptyComponent={
                    <View style={styles.modalNoDevicesContainer}>
                      <Text style={styles.modalNoDevicesText}>
                        {isScanning 
                          ? "Scanning for cycling computers..." 
                          : "No cycling computers found"}
                      </Text>
                    </View>
                  }
                  style={styles.modalDeviceList}
                />
              </View>
              
              <View style={styles.modalFooter}>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={closeDeviceModal}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                {isScanning && (
                  <TouchableOpacity 
                    style={[styles.modalButton, styles.stopButton]}
                    onPress={stopScan}
                  >
                    <Text style={styles.stopButtonText}>Stop Scan</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        </Modal>

        <View style={styles.dataContainer}>
          <Text style={styles.dataTitle}>
            {connectedDevice ? "Live Data" : "Performance Metrics"}
          </Text>
          <View style={styles.dataGrid}>
            <View
              style={[
                styles.dataBlock,
                !connectedDevice && styles.disconnectedBlock,
              ]}
            >
              <Text style={styles.dataLabel}>Heart Rate</Text>
              <Text
                style={[
                  styles.dataValue,
                  !connectedDevice && styles.disconnectedValue,
                ]}
              >
                {connectedDevice ? deviceData.heartRate : "--"}
              </Text>
              <Text style={styles.dataUnit}>BPM</Text>
            </View>
            <View
              style={[
                styles.dataBlock,
                !connectedDevice && styles.disconnectedBlock,
              ]}
            >
              <Text style={styles.dataLabel}>Cadence</Text>
              <Text
                style={[
                  styles.dataValue,
                  !connectedDevice && styles.disconnectedValue,
                ]}
              >
                {connectedDevice ? deviceData.cadence : "--"}
              </Text>
              <Text style={styles.dataUnit}>RPM</Text>
            </View>
            <View
              style={[
                styles.dataBlock,
                !connectedDevice && styles.disconnectedBlock,
              ]}
            >
              <Text style={styles.dataLabel}>Power</Text>
              <Text
                style={[
                  styles.dataValue,
                  !connectedDevice && styles.disconnectedValue,
                ]}
              >
                {connectedDevice ? deviceData.power : "--"}
              </Text>
              <Text style={styles.dataUnit}>W</Text>
            </View>
            <View
              style={[
                styles.dataBlock,
                !connectedDevice && styles.disconnectedBlock,
              ]}
            >
              <Text style={styles.dataLabel}>Speed</Text>
              <Text
                style={[
                  styles.dataValue,
                  !connectedDevice && styles.disconnectedValue,
                ]}
              >
                {connectedDevice ? deviceData.speed : "--"}
              </Text>
              <Text style={styles.dataUnit}>km/h</Text>
            </View>
            <View
              style={[
                styles.dataBlock,
                !connectedDevice && styles.disconnectedBlock,
              ]}
            >
              <Text style={styles.dataLabel}>Distance</Text>
              <Text
                style={[
                  styles.dataValue,
                  !connectedDevice && styles.disconnectedValue,
                ]}
              >
                {connectedDevice ? deviceData.distance.toFixed(1) : "--"}
              </Text>
              <Text style={styles.dataUnit}>km</Text>
            </View>
            <View
              style={[
                styles.dataBlock,
                !connectedDevice && styles.disconnectedBlock,
              ]}
            >
              <Text style={styles.dataLabel}>Signal</Text>
              <Text
                style={[
                  styles.dataValue,
                  !connectedDevice && styles.disconnectedValue,
                ]}
              >
                {connectedDevice ? deviceData.signalStrength : "--"}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    padding: 20,
  },
  content: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20,
    color: "#333",
    marginTop: 50,
  },
  connectionStatus: {
    backgroundColor: "#E8F5E8",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  connectedText: {
    fontSize: 16,
    color: "#2E7D32",
    fontWeight: "600",
    flex: 1,
  },
  disconnectButton: {
    backgroundColor: "#FF5722",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  disconnectButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
  },
  buttonContainer: {
    alignItems: "center",
    marginTop: 50,
    marginBottom: 10,
  },
  button: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    minWidth: 200,
    alignItems: "center",
  },
  scanningButton: {
    backgroundColor: "#FF9500",
  },
  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  dataContainer: {
    flex: 1,
    marginTop: 160,
  },
  dataTitle: {
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20,
    color: "#333",
  },
  dataGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  dataBlock: {
    backgroundColor: "white",
    width: "48%",
    padding: 15,
    marginBottom: 10,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  dataLabel: {
    fontSize: 14,
    color: "#666",
    marginBottom: 5,
    fontWeight: "500",
  },
  dataValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 2,
  },
  dataUnit: {
    fontSize: 12,
    color: "#999",
    fontWeight: "500",
  },
  disconnectedBlock: {
    opacity: 0.6,
    backgroundColor: "#f8f8f8",
  },
  disconnectedValue: {
    color: "#999",
  },
  deviceListContainer: {
    marginBottom: 20,
    flex: 1,
  },
  deviceListTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10,
    textAlign: "center",
  },
  deviceList: {
    flex: 1,
    maxHeight: 200,
  },
  noDevicesContainer: {
    padding: 20,
    alignItems: "center",
    backgroundColor: "#f8f8f8",
    borderRadius: 10,
    marginTop: 10,
  },
  noDevicesText: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
  },
  deviceItem: {
    backgroundColor: "white",
    padding: 15,
    marginVertical: 5,
    borderRadius: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  deviceName: {
    fontSize: 16,
    color: "#333",
    flex: 1,
  },
  connectButton: {
    backgroundColor: "#34C759",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
    marginLeft: 10,
  },
  connectButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
  },
  emptyText: {
    textAlign: "center",
    color: "#666",
    fontSize: 15,
    marginTop: 20,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    backgroundColor: "white",
    borderRadius: 20,
    width: "90%",
    maxHeight: "80%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#F0F0F0",
    justifyContent: "center",
    alignItems: "center",
  },
  closeButtonText: {
    fontSize: 18,
    color: "#666",
    fontWeight: "bold",
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  scanStatusText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 15,
  },
  modalDeviceList: {
    flex: 1,
  },
  modalDeviceItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#F8F8F8",
    padding: 15,
    marginVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  deviceInfo: {
    flex: 1,
  },
  modalDeviceName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 2,
  },
  modalDeviceId: {
    fontSize: 12,
    color: "#666",
  },
  modalDeviceType: {
    fontSize: 11,
    color: "#007AFF",
    fontWeight: "500",
    marginTop: 2,
  },
  modalConnectButton: {
    backgroundColor: "#34C759",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  modalConnectButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
  },
  modalNoDevicesContainer: {
    padding: 40,
    alignItems: "center",
  },
  modalNoDevicesText: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
  },
  modalFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: "#F0F0F0",
  },
  cancelButtonText: {
    color: "#666",
    fontSize: 16,
    fontWeight: "600",
  },
  stopButton: {
    backgroundColor: "#FF3B30",
  },
  stopButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
});

export default Livetracking;
