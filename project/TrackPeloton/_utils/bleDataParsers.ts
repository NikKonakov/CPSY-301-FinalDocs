import { Buffer } from 'buffer';

/**
 * BLE Data Parser Functions
 * Utility functions to parse Bluetooth Low Energy sensor data
 * according to Bluetooth SIG specifications
 */

/**
 * Parse heart rate data from Bluetooth characteristic
 * Follows the Heart Rate Measurement characteristic format (0x2A37)
 * @param data - Base64 encoded characteristic value
 * @returns Heart rate in beats per minute (0-300 bpm)
 */
export const parseHeartRateData = (data: string | null | undefined): number => {
  try {
    if (!data || data.length < 2) return 0;
    const bytes = Buffer.from(data, 'base64');
    const flags = bytes[0];
    let heartRate = 0;

    // Check if heart rate is in UINT16 format (bit 0 of flags)
    if (flags & 0x01) {
      heartRate = bytes[1] | (bytes[2] << 8);
    } else {
      heartRate = bytes[1];
    }

    return heartRate > 0 && heartRate < 300 ? heartRate : 0;
  } catch (error) {
    console.error('Heart rate parsing error:', error);
    return 0;
  }
};

/**
 * Parse speed and cadence data from Bluetooth characteristic
 * Follows the CSC Measurement characteristic format (0x2A5B)
 * @param data - Base64 encoded characteristic value
 * @param enableLogging - Enable detailed logging for debugging
 * @returns Object containing speed (km/h) and cadence (rpm)
 */
export const parseSpeedCadenceData = (
  data: string | null | undefined,
  enableLogging: boolean = false
): { speed: number; cadence: number } => {
  try {
    if (!data) return { speed: 0, cadence: 0 };
    const bytes = Buffer.from(data, 'base64');

    if (enableLogging) {
      console.log('Speed/cadence raw bytes:', Array.from(bytes));
    }

    if (bytes.length < 1) return { speed: 0, cadence: 0 };
    const flags = bytes[0];

    let speed = 0;
    let cadence = 0;

    // Check if wheel data is present (bit 0)
    if (flags & 0x01 && bytes.length >= 7) {
      const wheelRevolutions =
        bytes[1] | (bytes[2] << 8) | (bytes[3] << 16) | (bytes[4] << 24);
      const lastWheelEventTime = bytes[5] | (bytes[6] << 8);

      if (enableLogging) {
        console.log('Wheel data:', { wheelRevolutions, lastWheelEventTime });
      }

      if (lastWheelEventTime > 0) {
        const wheelCircumference = 2.1; // meters (standard 700c road bike wheel)
        const timeInSeconds = lastWheelEventTime / 1024;
        speed = (wheelRevolutions * wheelCircumference * 3.6) / timeInSeconds;
      }
    }

    // Check if crank data is present (bit 1)
    if (flags & 0x02 && bytes.length >= 11) {
      const crankRevolutions = bytes[7] | (bytes[8] << 8);
      const lastCrankEventTime = bytes[9] | (bytes[10] << 8);

      if (enableLogging) {
        console.log('Crank data:', { crankRevolutions, lastCrankEventTime });
      }

      if (lastCrankEventTime > 0) {
        const timeInSeconds = lastCrankEventTime / 1024;
        cadence = (crankRevolutions * 60) / timeInSeconds;
      }
    }

    // For cadence-only sensors, try alternative parsing methods
    if (cadence === 0 && bytes.length >= 3) {
      const possibleCadence1 = bytes[1] | (bytes[2] << 8);
      const possibleCadence2 = bytes[2];
      const possibleCadence3 = bytes[1];

      if (enableLogging) {
        console.log('Trying alternative cadence parsing:', {
          bytes: Array.from(bytes),
          method1: possibleCadence1,
          method2: possibleCadence2,
          method3: possibleCadence3,
        });
      }

      if (possibleCadence1 > 0 && possibleCadence1 < 300) {
        cadence = possibleCadence1;
      } else if (possibleCadence2 > 0 && possibleCadence2 < 300) {
        cadence = possibleCadence2;
      } else if (possibleCadence3 > 0 && possibleCadence3 < 300) {
        cadence = possibleCadence3;
      }

      if (cadence > 0 && enableLogging) {
        console.log('Alternative cadence parsing successful:', cadence);
      }
    }

    if (enableLogging) {
      console.log('Parsed speed/cadence:', { speed, cadence });
    }

    return {
      speed: speed > 0 && speed < 200 ? speed : 0,
      cadence: cadence > 0 && cadence < 300 ? cadence : 0,
    };
  } catch (error) {
    console.error('Speed/cadence parsing error:', error);
    return { speed: 0, cadence: 0 };
  }
};

/**
 * Parse power data from Bluetooth characteristic
 * Follows the Cycling Power Measurement characteristic format (0x2A63)
 * @param data - Base64 encoded characteristic value
 * @returns Power in watts (0-2000W)
 */
export const parsePowerData = (data: string | null | undefined): number => {
  try {
    if (!data || data.length < 4) return 0;
    const bytes = Buffer.from(data, 'base64');

    // Instantaneous power is in bytes 2-3 (little endian)
    const power = bytes[2] | (bytes[3] << 8);

    return power > 0 && power < 2000 ? power : 0;
  } catch (error) {
    console.error('Power parsing error:', error);
    return 0;
  }
};

/**
 * Parse battery level data from Bluetooth characteristic
 * Follows the Battery Level characteristic format (0x2A19)
 * @param data - Base64 encoded characteristic value
 * @returns Battery level percentage (0-100)
 */
export const parseBatteryData = (data: string | null | undefined): number => {
  try {
    if (!data || data.length < 1) return 0;
    const bytes = Buffer.from(data, 'base64');
    const batteryLevel = bytes[0];

    return batteryLevel >= 0 && batteryLevel <= 100 ? batteryLevel : 0;
  } catch (error) {
    console.error('Battery parsing error:', error);
    return 0;
  }
};

/**
 * Format time duration from seconds to HH:MM:SS or MM:SS
 * @param seconds - Time in seconds
 * @returns Formatted time string
 */
export const formatTimeDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  } else {
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
};

/**
 * Format GPS coordinates to readable string
 * @param lat - Latitude
 * @param lng - Longitude
 * @returns Formatted GPS string
 */
export const formatGPS = (lat: number, lng: number): string => {
  if (lat === 0 && lng === 0) return 'No GPS';
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
};
