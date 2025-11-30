import {
  parseHeartRateData,
  parsePowerData,
  parseSpeedCadenceData,
} from '@/_utils/bleDataParsers';
import * as Sentry from '@sentry/react-native';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

// Bluetooth SIG Service and Characteristic UUIDs
const BLE_SERVICES = {
  HEART_RATE: '0000180D-0000-1000-8000-00805F9B34FB',
  CYCLING_SPEED_CADENCE: '00001816-0000-1000-8000-00805F9B34FB',
  CYCLING_POWER: '00001818-0000-1000-8000-00805F9B34FB',
} as const;

const BLE_CHARACTERISTICS = {
  HEART_RATE: '00002A37-0000-1000-8000-00805F9B34FB',
  CYCLING_SPEED_CADENCE: '00002A5B-0000-1000-8000-00805F9B34FB',
  CYCLING_POWER: '00002A63-0000-1000-8000-00805F9B34FB',
} as const;

const IS_TEST_LOGGING_ENABLED = false;

/**
 * Custom React hook for monitoring BLE sensors and managing live cycling data.
 *
 * This hook handles real-time data monitoring from multiple Bluetooth sensors including:
 * - Heart rate monitors (HRM)
 * - Cycling speed and cadence sensors (CSC)
 * - Power meters
 *
 * All sensor data is automatically parsed and updated in real-time with comprehensive
 * error logging to Sentry.
 *
 * @returns {Object} Device monitoring object
 * @returns {Object} liveData - Object containing all live sensor data
 * @returns {number} liveData.heartRate - Current heart rate in BPM
 * @returns {number} liveData.cadence - Current cadence in RPM
 * @returns {number} liveData.power - Current power output in Watts
 * @returns {number} liveData.speed - Current speed in km/h
 * @returns {number} liveData.timeDuration - Session duration in seconds
 * @returns {Function} startDeviceMonitoring - Async function to start monitoring a device
 * @returns {Function} resetLiveData - Function to reset all live data to zero
 * @returns {Function} updateTimeDuration - Function to update session time duration
 *
 * @example
 * ```tsx
 * import { useDeviceMonitoring } from '@/hooks/useDeviceMonitoring';
 * import { useBluetooth } from '@/hooks/useBluetooth';
 *
 * function LiveTracking() {
 *   const { connectToDevice, connectedDevices } = useBluetooth();
 *   const { liveData, startDeviceMonitoring, resetLiveData } = useDeviceMonitoring();
 *
 *   const handleConnect = async (device) => {
 *     const success = await connectToDevice(device);
 *     if (success) {
 *       // Start monitoring the device's sensors
 *       await startDeviceMonitoring(device, connectedDevices);
 *     }
 *   };
 *
 *   const handleReset = () => {
 *     resetLiveData();
 *   };
 *
 *   return (
 *     <View>
 *       <Text>Heart Rate: {liveData.heartRate} bpm</Text>
 *       <Text>Power: {liveData.power} W</Text>
 *       <Text>Speed: {liveData.speed} km/h</Text>
 *       <Text>Cadence: {liveData.cadence} rpm</Text>
 *       <Button onPress={handleReset} title="Reset Data" />
 *     </View>
 *   );
 * }
 * ```
 *
 * @remarks
 * - Automatically discovers and monitors all available sensor services
 * - Uses Bluetooth SIG standard UUIDs for sensor identification
 * - All sensor data updates trigger Sentry breadcrumbs for debugging
 * - Shows alert if no data received after 10 seconds
 * - Handles multiple sensors simultaneously
 * - Updates are real-time and automatically trigger re-renders
 *
 * Supported Bluetooth Services:
 * - Heart Rate Service (UUID: 0000180D)
 * - Cycling Speed and Cadence Service (UUID: 00001816)
 * - Cycling Power Service (UUID: 00001818)
 *
 * @see {@link https://www.bluetooth.com/specifications/specs/ Bluetooth SIG Specifications}
 */
export const useDeviceMonitoring = () => {
  const [liveData, setLiveData] = useState({
    heartRate: 0,
    cadence: 0,
    power: 0,
    speed: 0,
    timeDuration: 0,
  });

  /**
   * Internal function to monitor heart rate sensor data from BLE device.
   *
   * @param {unknown[]} services - Array of BLE services from the device
   * @private
   *
   * @remarks
   * - Searches for Heart Rate Service (0000180D)
   * - Sets up continuous monitoring of heart rate characteristic
   * - Updates liveData.heartRate on each notification
   * - Logs all data updates to Sentry
   */
  const monitorHeartRate = async (services: unknown[]) => {
    try {
      for (const service of services) {
        if (
          service.uuid.toLowerCase().includes('180d') ||
          service.uuid === BLE_SERVICES.HEART_RATE
        ) {
          const characteristics = await service.characteristics();

          for (const char of characteristics) {
            if (
              char.uuid.toLowerCase().includes('2a37') ||
              char.uuid === BLE_CHARACTERISTICS.HEART_RATE
            ) {
              char.monitor((error: unknown, characteristic: unknown) => {
                if (error) {
                  Sentry.captureException(error, {
                    tags: { feature: 'bluetooth', sensor: 'heart_rate' },
                  });
                  return;
                }
                if (characteristic && characteristic.value) {
                  const heartRate = parseHeartRateData(characteristic.value);
                  setLiveData((prev) => ({ ...prev, heartRate }));

                  Sentry.addBreadcrumb({
                    category: 'sensor_data',
                    message: 'Heart rate data received',
                    level: 'info',
                    data: { heartRate },
                  });
                }
              });
            }
          }
        }
      }
    } catch (error) {
      Sentry.captureException(error, {
        tags: { feature: 'bluetooth', sensor: 'heart_rate', action: 'monitor' },
      });
    }
  };

  /**
   * Internal function to monitor speed and cadence sensor data from BLE device.
   *
   * @param {unknown[]} services - Array of BLE services from the device
   * @private
   *
   * @remarks
   * - Searches for Cycling Speed and Cadence Service (00001816)
   * - Sets up continuous monitoring of CSC characteristic
   * - Updates liveData.speed and liveData.cadence on each notification
   * - Only updates values if they are greater than zero
   * - Logs all data updates to Sentry
   */
  const monitorSpeedCadence = async (services: unknown[]) => {
    try {
      for (const service of services) {
        if (
          service.uuid.toLowerCase().includes('1816') ||
          service.uuid === BLE_SERVICES.CYCLING_SPEED_CADENCE
        ) {
          const characteristics = await service.characteristics();

          for (const char of characteristics) {
            if (
              char.uuid.toLowerCase().includes('2a5b') ||
              char.uuid === BLE_CHARACTERISTICS.CYCLING_SPEED_CADENCE
            ) {
              char.monitor((error: unknown, characteristic: unknown) => {
                if (error) {
                  Sentry.captureException(error, {
                    tags: { feature: 'bluetooth', sensor: 'speed_cadence' },
                  });
                  return;
                }
                if (characteristic && characteristic.value) {
                  const { speed, cadence } = parseSpeedCadenceData(
                    characteristic.value,
                    IS_TEST_LOGGING_ENABLED
                  );

                  setLiveData((prev) => {
                    const newData = { ...prev };
                    if (speed > 0) newData.speed = speed;
                    if (cadence > 0) newData.cadence = cadence;
                    return newData;
                  });

                  Sentry.addBreadcrumb({
                    category: 'sensor_data',
                    message: 'Speed/cadence data received',
                    level: 'info',
                    data: { speed, cadence },
                  });
                }
              });
            }
          }
        }
      }
    } catch (error) {
      Sentry.captureException(error, {
        tags: {
          feature: 'bluetooth',
          sensor: 'speed_cadence',
          action: 'monitor',
        },
      });
    }
  };

  /**
   * Internal function to monitor power meter data from BLE device.
   *
   * @param {unknown[]} services - Array of BLE services from the device
   * @private
   *
   * @remarks
   * - Searches for Cycling Power Service (00001818)
   * - Sets up continuous monitoring of power characteristic
   * - Updates liveData.power on each notification
   * - Logs all data updates to Sentry
   */
  const monitorPower = async (services: unknown[]) => {
    try {
      for (const service of services) {
        if (
          service.uuid.toLowerCase().includes('1818') ||
          service.uuid === BLE_SERVICES.CYCLING_POWER
        ) {
          const characteristics = await service.characteristics();

          for (const char of characteristics) {
            if (
              char.uuid.toLowerCase().includes('2a63') ||
              char.uuid === BLE_CHARACTERISTICS.CYCLING_POWER
            ) {
              char.monitor((error: unknown, characteristic: unknown) => {
                if (error) {
                  Sentry.captureException(error, {
                    tags: { feature: 'bluetooth', sensor: 'power' },
                  });
                  return;
                }
                if (characteristic && characteristic.value) {
                  const power = parsePowerData(characteristic.value);
                  setLiveData((prev) => ({ ...prev, power }));

                  Sentry.addBreadcrumb({
                    category: 'sensor_data',
                    message: 'Power data received',
                    level: 'info',
                    data: { power },
                  });
                }
              });
            }
          }
        }
      }
    } catch (error) {
      Sentry.captureException(error, {
        tags: { feature: 'bluetooth', sensor: 'power', action: 'monitor' },
      });
    }
  };

  /**
   * Starts monitoring all available sensors on a connected BLE device.
   *
   * @param {any} device - The connected BLE device to monitor
   * @param {any[]} connectedDevices - Array of all currently connected devices
   *
   * @remarks
   * - Automatically discovers all services and characteristics
   * - Monitors heart rate, speed/cadence, and power simultaneously
   * - Shows alert if no data received after 10 seconds
   * - All monitoring operations run in parallel for efficiency
   * - Logs monitoring start and any errors to Sentry
   * - Call this after successfully connecting to a device
   *
   * @example
   * ```tsx
   * const success = await connectToDevice(device);
   * if (success) {
   *   await startDeviceMonitoring(device, connectedDevices);
   * }
   * ```
   */
  const startDeviceMonitoring = async (
    device: unknown,
    connectedDevices: unknown[]
  ) => {
    try {
      Sentry.addBreadcrumb({
        category: 'bluetooth',
        message: `Starting device monitoring: ${device.name}`,
        level: 'info',
        data: { deviceId: device.id },
      });

      await device.discoverAllServicesAndCharacteristics();
      const services = await device.services();

      // Monitor all sensor types
      await Promise.all([
        monitorHeartRate(services),
        monitorSpeedCadence(services),
        monitorPower(services),
      ]);

      // Check if no data received after 10 seconds
      setTimeout(() => {
        if (
          connectedDevices.length > 0 &&
          liveData.heartRate === 0 &&
          liveData.power === 0 &&
          liveData.speed === 0
        ) {
          Alert.alert(
            'No Data',
            'Connected but no live data received. Check your sensors.',
            [{ text: 'OK' }]
          );

          Sentry.captureMessage('No sensor data received', {
            level: 'warning',
            tags: { feature: 'bluetooth', sensor: 'all' },
            extra: { deviceId: device.id, deviceName: device.name },
          });
        }
      }, 10000);
    } catch (error) {
      Sentry.captureException(error, {
        tags: { feature: 'bluetooth', action: 'start_monitoring' },
        extra: { deviceId: device.id, deviceName: device.name },
      });
    }
  };

  /**
   * Resets all live sensor data to zero.
   *
   * @remarks
   * - Resets heart rate, cadence, power, speed, and time to 0
   * - Useful when disconnecting devices or starting a new session
   * - Does not affect device connections
   */
  const resetLiveData = useCallback(() => {
    setLiveData({
      heartRate: 0,
      cadence: 0,
      power: 0,
      speed: 0,
      timeDuration: 0,
    });
  }, []);

  /**
   * Updates the session time duration in live data.
   *
   * @param {number} duration - The session duration in seconds
   *
   * @remarks
   * - Should be called from a timer or external time tracking mechanism
   * - Updates liveData.timeDuration
   * - Typically used with useSessionTimer hook
   *
   * @example
   * ```tsx
   * const { elapsedTime } = useSessionTimer();
   *
   * useEffect(() => {
   *   updateTimeDuration(elapsedTime);
   * }, [elapsedTime, updateTimeDuration]);
   * ```
   */
  const updateTimeDuration = useCallback((duration: number) => {
    setLiveData((prev) => ({ ...prev, timeDuration: duration }));
  }, []);

  return {
    liveData,
    startDeviceMonitoring,
    resetLiveData,
    updateTimeDuration,
  };
};
