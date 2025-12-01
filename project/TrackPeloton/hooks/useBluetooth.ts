import * as Sentry from '@sentry/react-native';
import { useEffect, useRef, useState } from 'react';
import { Alert, Permission, PermissionsAndroid, Platform } from 'react-native';
import { BleManager } from 'react-native-ble-plx';

/**
 * Custom React hook for managing Bluetooth Low Energy (BLE) connections and device scanning.
 *
 * This hook provides a complete interface for BLE operations including:
 * - Automatic permission handling for Android (API 31+ and below)
 * - Device scanning and discovery
 * - Device connection management
 * - Automatic cleanup on unmount
 * - Comprehensive Sentry error logging
 *
 * @returns {Object} Bluetooth management object
 * @returns {React.MutableRefObject<BleManager>} bleManagerRef - Reference to the BLE manager instance
 * @returns {Array<any>} devices - List of discovered BLE devices during scanning
 * @returns {Array<any>} connectedDevices - List of currently connected BLE devices
 * @returns {boolean} isScanning - Flag indicating if device scanning is in progress
 * @returns {boolean} permissionsGranted - Flag indicating if required permissions are granted
 * @returns {Function} scanForDevices - Function to start/stop device scanning
 * @returns {Function} stopScan - Function to explicitly stop device scanning
 * @returns {Function} connectToDevice - Async function to connect to a specific device
 * @returns {Function} disconnectDevice - Async function to disconnect from a specific device
 * @returns {Function} disconnectAllDevices - Async function to disconnect from all devices
 *
 * @example
 * ```tsx
 * import { useBluetooth } from '@/hooks/useBluetooth';
 *
 * function BluetoothComponent() {
 *   const {
 *     devices,
 *     connectedDevices,
 *     isScanning,
 *     scanForDevices,
 *     connectToDevice,
 *     disconnectDevice,
 *     disconnectAllDevices
 *   } = useBluetooth();
 *
 *   // Start scanning for devices
 *   const handleScan = () => {
 *     scanForDevices(); // Starts scanning, or stops if already scanning
 *   };
 *
 *   // Connect to a discovered device
 *   const handleConnect = async (device) => {
 *     const success = await connectToDevice(device);
 *     if (success) {
 *       console.log('Connected successfully!');
 *     }
 *   };
 *
 *   // Disconnect a specific device
 *   const handleDisconnect = async (device) => {
 *     await disconnectDevice(device);
 *   };
 *
 *   // Disconnect all devices
 *   const handleDisconnectAll = async () => {
 *     await disconnectAllDevices();
 *   };
 *
 *   return (
 *     <View>
 *       <Button onPress={handleScan} title={isScanning ? 'Stop' : 'Scan'} />
 *       {devices.map(device => (
 *         <Button key={device.id} onPress={() => handleConnect(device)} title={device.name} />
 *       ))}
 *     </View>
 *   );
 * }
 * ```
 *
 * @remarks
 * - Automatically requests Bluetooth permissions on mount
 * - On Android API 31+, requests BLUETOOTH_SCAN, BLUETOOTH_CONNECT, and location permissions
 * - On Android API <31, requests only location permissions
 * - Automatically cleans up BLE manager on unmount
 * - All operations are logged to Sentry for debugging
 * - Scanning automatically stops when `isScanning` is toggled
 *
 * @see {@link https://github.com/dotintent/react-native-ble-plx BLE PLX Documentation}
 */
// Device type from react-native-ble-plx
type Device = import('react-native-ble-plx').Device;

export const useBluetooth = () => {
  const bleManagerRef = useRef(new BleManager());
  const [devices, setDevices] = useState<Device[]>([]);
  const [connectedDevices, setConnectedDevices] = useState<Device[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [permissionsGranted, setPermissionsGranted] = useState(false);

  useEffect(() => {
    const requestBluetoothPermissions = async () => {
      try {
        if (Platform.OS === 'android') {
          let permissionsToRequest: Permission[] = [];

          if (Platform.Version >= 31) {
            permissionsToRequest.push(
              PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
              PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
              PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
              PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT
            );
          } else {
            permissionsToRequest.push(
              PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
              PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION
            );
          }

          const granted =
            await PermissionsAndroid.requestMultiple(permissionsToRequest);
          const allGranted = Object.values(granted).every(
            (permission) => permission === PermissionsAndroid.RESULTS.GRANTED
          );

          if (!allGranted) {
            Alert.alert(
              'Permissions Required',
              'Bluetooth permissions are required to scan for devices.'
            );
            Sentry.captureMessage('Bluetooth permissions denied', {
              level: 'warning',
              tags: { feature: 'bluetooth' },
            });
            setPermissionsGranted(false);
            return false;
          }
          setPermissionsGranted(true);
        } else {
          setPermissionsGranted(true);
        }
        return true;
      } catch (error) {
        Sentry.captureException(error, {
          tags: { feature: 'bluetooth', action: 'permission_request' },
        });
        setPermissionsGranted(false);
        return false;
      }
    };

    requestBluetoothPermissions();

    const bleManager = bleManagerRef.current;

    return () => {
      try {
        bleManager.stopDeviceScan();
      } catch (error) {
        Sentry.captureException(error, {
          tags: { feature: 'bluetooth', action: 'cleanup' },
        });
      }
      bleManager.destroy();
    };
  }, []);

  /**
   * Checks if a device is a Wahoo speed or cadence sensor.
   * Filters scan results to only show Wahoo speed/cadence sensors.
   *
   * @param {any} device - The BLE device to check
   * @returns {boolean} True if device is a Wahoo speed or cadence sensor
   *
   * @remarks
   * - Matches common Wahoo speed/cadence sensor names
   * - Case-insensitive matching
   * - Includes combo speed/cadence sensors
   */
  const isWahooSpeedCadenceSensor = (device: Device | null): boolean => {
    if (!device || !device.name) return false;

    const deviceName = device.name.toLowerCase();

    // Common Wahoo speed/cadence sensor name patterns
    const wahooSpeedCadencePatterns = [
      'wahoo speed',
      'wahoo cadence',
      'wahoo rpm',
      'wahoo blue sc', // Speed/Cadence combo
      'wahoo sc', // Speed/Cadence combo
      'wahoo speed sensor',
      'wahoo cadence sensor',
      'wahoo rpm cadence',
      'wahoo rpm speed',
    ];

    // Check if device name contains "wahoo" and speed/cadence keywords
    const hasWahoo = deviceName.includes('wahoo');
    const hasSpeedCadence =
      deviceName.includes('speed') ||
      deviceName.includes('cadence') ||
      deviceName.includes('rpm') ||
      deviceName.includes('sc');

    // Must be Wahoo brand AND speed/cadence related
    if (hasWahoo && hasSpeedCadence) {
      return true;
    }

    // Also check against known patterns
    return wahooSpeedCadencePatterns.some((pattern) =>
      deviceName.includes(pattern)
    );
  };

  /**
   * Initiates BLE device scanning or stops it if already scanning.
   * Discovered devices with names will be added to the devices array.
   * FILTERED: Only shows Wahoo speed and cadence sensors in scan results.
   *
   * @remarks
   * - Toggles scanning state automatically
   * - Clears previous device list on new scan
   * - Only adds devices that have a name property
   * - Filters to only show Wahoo speed/cadence sensors
   * - Prevents duplicate devices in the list
   * - Logs scan activity to Sentry
   * - Note: Once connected, all sensor types (HR, power, speed, cadence) are still monitored
   */
  const scanForDevices = () => {
    if (isScanning) {
      stopScan();
      return;
    }

    setDevices([]);
    setIsScanning(true);

    Sentry.addBreadcrumb({
      category: 'bluetooth',
      message: 'Started scanning for Wahoo speed/cadence sensors',
      level: 'info',
    });

    bleManagerRef.current.startDeviceScan(
      null,
      null,
      (error: BleError | null, device: Device | null) => {
        if (error) {
          setIsScanning(false);
          Sentry.captureException(error, {
            tags: { feature: 'bluetooth', action: 'scan' },
          });
          return;
        }

        // Filter: Only add Wahoo speed/cadence sensors to the device list
        if (device && device.name && isWahooSpeedCadenceSensor(device)) {
          setDevices((prevDevices: Device[]) => {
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

  /**
   * Explicitly stops BLE device scanning.
   *
   * @remarks
   * - Safe to call even if not currently scanning
   * - Updates isScanning state to false
   * - Logs stop action to Sentry
   */
  const stopScan = () => {
    try {
      bleManagerRef.current.stopDeviceScan();
      setIsScanning(false);

      Sentry.addBreadcrumb({
        category: 'bluetooth',
        message: 'Stopped scanning for devices',
        level: 'info',
      });
    } catch (error) {
      Sentry.captureException(error, {
        tags: { feature: 'bluetooth', action: 'stop_scan' },
      });
    }
  };

  /**
   * Connects to a specific BLE device.
   *
   * @param {any} device - The BLE device object to connect to (from react-native-ble-plx)
   * @returns {Promise<boolean>} Promise that resolves to true if connection successful, false otherwise
   *
   * @remarks
   * - Adds device to connectedDevices array on success
   * - Shows alert on connection failure
   * - Logs all connection attempts and results to Sentry
   * - Device object should be obtained from scanning results
   *
   * @example
   * ```tsx
   * const success = await connectToDevice(device);
   * if (success) {
   *   // Start monitoring device sensors
   *   await startDeviceMonitoring(device);
   * }
   * ```
   */
  const connectToDevice = async (device: Device): Promise<boolean> => {
    try {
      Sentry.addBreadcrumb({
        category: 'bluetooth',
        message: `Attempting to connect to device: ${device.name}`,
        level: 'info',
        data: { deviceId: device.id },
      });

      await device.connect();
      setConnectedDevices((prev) => [...prev, device]);

      Sentry.captureMessage('Device connected successfully', {
        level: 'info',
        tags: { feature: 'bluetooth', action: 'connect' },
        extra: { deviceId: device.id, deviceName: device.name },
      });

      return true;
    } catch (error) {
      Sentry.captureException(error, {
        tags: { feature: 'bluetooth', action: 'connect' },
        extra: { deviceId: device.id, deviceName: device.name },
      });
      Alert.alert('Connection Failed', 'Failed to connect to device');
      return false;
    }
  };

  /**
   * Disconnects from a specific BLE device.
   *
   * @param {any} device - The BLE device object to disconnect from
   *
   * @remarks
   * - Removes device from connectedDevices array
   * - Logs disconnection to Sentry
   * - Safe to call even if device is not connected
   * - Handles errors gracefully
   */
  const disconnectDevice = async (device: Device) => {
    try {
      await device.cancelConnection();
      setConnectedDevices((prev) => prev.filter((d) => d.id !== device.id));

      Sentry.addBreadcrumb({
        category: 'bluetooth',
        message: `Disconnected device: ${device.name}`,
        level: 'info',
        data: { deviceId: device.id },
      });
    } catch (error) {
      Sentry.captureException(error, {
        tags: { feature: 'bluetooth', action: 'disconnect' },
        extra: { deviceId: device.id, deviceName: device.name },
      });
    }
  };

  /**
   * Disconnects from all currently connected BLE devices.
   *
   * @remarks
   * - Iterates through all connected devices and disconnects each
   * - Logs total device count to Sentry
   * - Useful for cleanup or reset operations
   * - All devices are removed from connectedDevices array
   */
  const disconnectAllDevices = async () => {
    try {
      for (const device of connectedDevices) {
        await disconnectDevice(device);
      }

      Sentry.addBreadcrumb({
        category: 'bluetooth',
        message: 'Disconnected all devices',
        level: 'info',
        data: { deviceCount: connectedDevices.length },
      });
    } catch (error) {
      Sentry.captureException(error, {
        tags: { feature: 'bluetooth', action: 'disconnect_all' },
      });
    }
  };

  return {
    bleManagerRef,
    devices,
    connectedDevices,
    isScanning,
    permissionsGranted,
    scanForDevices,
    stopScan,
    connectToDevice,
    disconnectDevice,
    disconnectAllDevices,
  };
};
