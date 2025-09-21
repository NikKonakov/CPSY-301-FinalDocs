// @ts-nocheck
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Button, PermissionsAndroid, FlatList, Platform, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { BleManager, Device } from 'react-native-ble-plx';

/**
 * React component for the main app screen, integrating Bluetooth functionality.
 */
const Performance = () => {
  // Bluetooth state management
  const bleManagerRef = useRef(new BleManager());
  const [devices, setDevices] = useState<Device[]>([]);
  const [connectedDevice, setConnectedDevice] = useState<Device | null>(null);
  const [isScanning, setIsScanning] = useState(false);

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

  /**
   * useEffect hook to request Bluetooth permissions on component mount.
   * Also sets up a cleanup function to destroy the BleManager instance.
   */
  useEffect(() => {
    /**
     * Requests ACCESS_FINE_LOCATION permission for Bluetooth functionality.
     */
    const requestBluetoothPermissions = async () => {
      try {
        if (Platform.OS === 'android') {
          const permissionsToRequest: string[] = [
            // @ts-ignore: PermissionsAndroid may not have this property in older RN types
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          ];

          // Android 12+ additional Bluetooth permissions
          if (Platform.Version >= 31) {
            // @ts-ignore newer permissions might not be in older RN types
            permissionsToRequest.push(
              PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
              PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT
            );
          }

          const granted = await PermissionsAndroid.requestMultiple(permissionsToRequest);

          const allGranted = Object.values(granted).every(
            (value) => value === PermissionsAndroid.RESULTS.GRANTED
          );

          if (allGranted) {
            console.log('Bluetooth permissions granted');
          } else {
            console.log('Bluetooth permissions denied');
          }
        }
      } catch (err) {
        console.warn(err);
      }
    };

    requestBluetoothPermissions();

    // Cleanup function to stop scanning and destroy BleManager
    return () => {
      try {
        bleManagerRef.current.stopDeviceScan();
      } catch {}
      bleManagerRef.current.destroy();
    };
  }, []);

  /**
   * Scans for nearby Bluetooth devices and updates the devices state.
   */
  const scanForDevices = () => {
    if (isScanning) {
      // Show confirmation dialog if already scanning
      Alert.alert(
        'Stop Scanning',
        'Are you sure you want to stop scanning for devices?',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Stop',
            style: 'destructive',
            onPress: stopScan,
          },
        ]
      );
      return;
    }

    console.log('Starting device scan...');
    setDevices([]);
    setIsScanning(true);
    
    bleManagerRef.current.startDeviceScan(null, null, (error: Error | null, device: Device | null) => {
      if (error) {
        console.log('Scan error:', error);
        return;
      }
      if (device) {
        console.log('Found device:', device.name, device.id);
        setDevices((prevDevices: Device[]) => {
          const deviceExists = prevDevices.some((d: Device) => d.id === device.id);
          if (!deviceExists) {
            console.log('Adding new device to list:', device.name);
            return [...prevDevices, device];
          }
          return prevDevices;
        });
      }
    });
    
    // Auto-stop scan after 30 seconds
    setTimeout(() => {
      try {
        console.log('Auto-stopping scan after 15 seconds');
        bleManagerRef.current.stopDeviceScan();
        setIsScanning(false);
      } catch (error) {
        console.log('Error stopping scan:', error);
      }
    }, 30000);
  };

  const stopScan = () => {
    try {
      bleManagerRef.current.stopDeviceScan();
      setIsScanning(false);
    } catch {}
  };

  const connectToDevice = async (device: Device) => {
    try {
      console.log('Connecting to device:', device.name, device.id);
      await device.connect();
      setConnectedDevice(device);
      console.log('Connected to device:', device.name);

      // Start monitoring device characteristics
      startDeviceMonitoring(device);
    } catch (error) {
      console.error('Failed to connect to device:', error);
    }
  };

  const disconnectDevice = async () => {
    if (connectedDevice) {
      try {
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
        console.log('Disconnected from device');
      } catch (error) {
        console.error('Failed to disconnect:', error);
      }
    }
  };

  const startDeviceMonitoring = async (device: Device) => {
    try {
      // Discover services and characteristics
      const services = await device.discoverAllServicesAndCharacteristics();

      // Mock data simulation - replace with actual characteristic reading
      const interval = setInterval(() => {
        if (connectedDevice) {
          setDeviceData(prev => ({
            heartRate: Math.floor(Math.random() * 40) + 120, // 120-160 bpm
            cadence: Math.floor(Math.random() * 20) + 80, // 80-100 rpm
            power: Math.floor(Math.random() * 100) + 150, // 150-250 watts
            speed: Math.floor(Math.random() * 10) + 20, // 20-30 km/h
            distance: prev.distance + 0.1, // Increment distance
            calories: prev.calories + Math.floor(Math.random() * 3) + 1, // Increment calories
            battery: Math.floor(Math.random() * 20) + 80, // 80-100%
            signalStrength: Math.floor(Math.random() * 20) + 80, // 80-100%
          }));
        } else {
          clearInterval(interval);
        }
      }, 1000);
    } catch (error) {
      console.error('Failed to start monitoring:', error);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.welcomeText}>Live Data Tracking</Text>

        {/* Connection Status */}
        {connectedDevice ? (
          <View style={styles.connectionStatus}>
            <Text style={styles.connectedText}>
              Connected to: {connectedDevice.name}
            </Text>
            <TouchableOpacity style={styles.disconnectButton} onPress={disconnectDevice}>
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
                {isScanning ? 'Stop Scanning' : 'Scan for Devices'}
              </Text>
            </TouchableOpacity>

            <Text style={styles.emptyText}>
              {isScanning ? 'Scanning for devices...' : 'No devices found. Tap "Scan for Devices" to start.'}
            </Text>
          </View>
        )}

        {/* Data Display Blocks */}
        <View style={styles.dataContainer}>
          <Text style={styles.dataTitle}>
            {connectedDevice ? 'Live Data' : 'Performance Metrics'}
          </Text>

          <View style={styles.dataGrid}>
            <View style={[styles.dataBlock, !connectedDevice && styles.disconnectedBlock]}>
              <Text style={styles.dataLabel}>Heart Rate</Text>
              <Text style={[styles.dataValue, !connectedDevice && styles.disconnectedValue]}>
                {connectedDevice ? deviceData.heartRate : '--'}
              </Text>
              <Text style={styles.dataUnit}>BPM</Text>
            </View>

            <View style={[styles.dataBlock, !connectedDevice && styles.disconnectedBlock]}>
              <Text style={styles.dataLabel}>Cadence</Text>
              <Text style={[styles.dataValue, !connectedDevice && styles.disconnectedValue]}>
                {connectedDevice ? deviceData.cadence : '--'}
              </Text>
              <Text style={styles.dataUnit}>RPM</Text>
            </View>

            <View style={[styles.dataBlock, !connectedDevice && styles.disconnectedBlock]}>
              <Text style={styles.dataLabel}>Power</Text>
              <Text style={[styles.dataValue, !connectedDevice && styles.disconnectedValue]}>
                {connectedDevice ? deviceData.power : '--'}
              </Text>
              <Text style={styles.dataUnit}>W</Text>
            </View>

            <View style={[styles.dataBlock, !connectedDevice && styles.disconnectedBlock]}>
              <Text style={styles.dataLabel}>Speed</Text>
              <Text style={[styles.dataValue, !connectedDevice && styles.disconnectedValue]}>
                {connectedDevice ? deviceData.speed : '--'}
              </Text>
              <Text style={styles.dataUnit}>km/h</Text>
            </View>

            <View style={[styles.dataBlock, !connectedDevice && styles.disconnectedBlock]}>
              <Text style={styles.dataLabel}>Distance</Text>
              <Text style={[styles.dataValue, !connectedDevice && styles.disconnectedValue]}>
                {connectedDevice ? deviceData.distance.toFixed(1) : '--'}
              </Text>
              <Text style={styles.dataUnit}>km</Text>
            </View>

            <View style={[styles.dataBlock, !connectedDevice && styles.disconnectedBlock]}>
              <Text style={styles.dataLabel}>Signal</Text>
              <Text style={[styles.dataValue, !connectedDevice && styles.disconnectedValue]}>
                {connectedDevice ? deviceData.signalStrength : '--'}
              </Text>
            </View>
          </View>
        </View>

        {/* Device List */}
        {!connectedDevice && (
          <View style={styles.deviceListContainer}>
            <Text style={styles.deviceListTitle}>
              {isScanning ? 'Available Devices' : 'Discovered Devices'}
            </Text>

            {devices.length > 0 ? (
              <FlatList
                data={devices}
                keyExtractor={(item: Device) => item.id}
                renderItem={({ item }: { item: Device }) => (
                  <View style={styles.deviceItem}>
                    <Text style={styles.deviceName}>
                      {item.name ?? 'Unknown device'}
                    </Text>
                    <TouchableOpacity
                      style={styles.connectButton}
                      onPress={() => connectToDevice(item)}
                    >
                      <Text style={styles.connectButtonText}>Connect</Text>
                    </TouchableOpacity>
                  </View>
                )}
                style={styles.deviceList}
                showsVerticalScrollIndicator={false}
              />
            ) : (
              <View style={styles.noDevicesContainer}>
                <Text style={styles.noDevicesText}>
                  {isScanning ? 'Searching for devices...' : 'No devices found yet'}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  content: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
    marginTop: 50,
  },
  connectionStatus: {
    backgroundColor: '#E8F5E8',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  connectedText: {
    fontSize: 16,
    color: '#2E7D32',
    fontWeight: '600',
    flex: 1,
  },
  disconnectButton: {
    backgroundColor: '#FF5722',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  disconnectButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  buttonContainer: {
    alignItems: 'center',
    marginTop: 50,
    marginBottom: 10,
  },
  button: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    minWidth: 200,
    alignItems: 'center',
  },
  scanningButton: {
    backgroundColor: '#FF9500',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  dataContainer: {
    flex: 1,
    marginTop: 160,
  },
  dataTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  dataGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  dataBlock: {
    backgroundColor: 'white',
    width: '48%',
    padding: 15,
    marginBottom: 10,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  dataLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
    fontWeight: '500',
  },
  dataValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 2,
  },
  dataUnit: {
    fontSize: 12,
    color: '#999',
    fontWeight: '500',
  },
  disconnectedBlock: {
    opacity: 0.6,
    backgroundColor: '#f8f8f8',
  },
  disconnectedValue: {
    color: '#999',
  },
  deviceListContainer: {
    marginTop: 20,
    flex: 1,
  },
  deviceListTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    textAlign: 'center',
  },
  deviceList: {
    flex: 1,
    maxHeight: 200,
  },
  noDevicesContainer: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#f8f8f8',
    borderRadius: 10,
    marginTop: 10,
  },
  noDevicesText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  deviceItem: {
    backgroundColor: 'white',
    padding: 15,
    marginVertical: 5,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  deviceName: {
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  connectButton: {
    backgroundColor: '#34C759',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
    marginLeft: 10,
  },
  connectButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 15,
    marginTop: 20,
  },
});

export default Performance;