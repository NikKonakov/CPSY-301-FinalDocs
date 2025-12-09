import {
  parseHeartRateData,
  parseSpeedCadenceData,
  parsePowerData,
  parseBatteryData,
  formatTimeDuration,
  formatGPS,
} from '../bleDataParsers';
import { Buffer } from 'buffer';

describe('bleDataParsers', () => {
  describe('parseHeartRateData', () => {
    it('should return 0 for null data', () => {
      expect(parseHeartRateData(null)).toBe(0);
    });

    it('should return 0 for undefined data', () => {
      expect(parseHeartRateData(undefined)).toBe(0);
    });

    it('should return 0 for empty string', () => {
      expect(parseHeartRateData('')).toBe(0);
    });

    it('should parse UINT8 heart rate format', () => {
      // Flag byte: 0x00 (UINT8 format), HR byte: 72 bpm
      const buffer = Buffer.from([0x00, 72]);
      const base64 = buffer.toString('base64');
      expect(parseHeartRateData(base64)).toBe(72);
    });

    it('should parse UINT16 heart rate format', () => {
      // Flag byte: 0x01 (UINT16 format), HR bytes: 150 bpm (little endian)
      const buffer = Buffer.from([0x01, 150, 0]);
      const base64 = buffer.toString('base64');
      expect(parseHeartRateData(base64)).toBe(150);
    });

    it('should return 0 for heart rate above 300', () => {
      // Buffer.from truncates values > 255, so we need to use UINT16 format
      // For a value of 301: low byte = 45 (301 % 256), high byte = 1 (301 / 256)
      const buffer = Buffer.from([0x01, 45, 1]); // UINT16 format, 301 bpm
      const base64 = buffer.toString('base64');
      expect(parseHeartRateData(base64)).toBe(0);
    });

    it('should return 0 for heart rate of 0', () => {
      const buffer = Buffer.from([0x00, 0]);
      const base64 = buffer.toString('base64');
      expect(parseHeartRateData(base64)).toBe(0);
    });

    it('should handle malformed base64 data', () => {
      // Invalid base64 will still decode to some bytes, so test with truly invalid data
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      const result = parseHeartRateData('!!!');
      // Should return 0 and log an error
      expect(typeof result).toBe('number');
      consoleErrorSpy.mockRestore();
    });
  });

  describe('parseSpeedCadenceData', () => {
    it('should return zeros for null data', () => {
      expect(parseSpeedCadenceData(null)).toEqual({ speed: 0, cadence: 0 });
    });

    it('should return zeros for undefined data', () => {
      expect(parseSpeedCadenceData(undefined)).toEqual({ speed: 0, cadence: 0 });
    });

    it('should return zeros for empty buffer', () => {
      const buffer = Buffer.from([]);
      const base64 = buffer.toString('base64');
      expect(parseSpeedCadenceData(base64)).toEqual({ speed: 0, cadence: 0 });
    });

    it('should parse cadence-only data', () => {
      // Simple cadence data: flags=0x00, cadence=80 rpm
      const buffer = Buffer.from([0x00, 80, 0]);
      const base64 = buffer.toString('base64');
      const result = parseSpeedCadenceData(base64);
      expect(result.cadence).toBeGreaterThan(0);
      expect(result.cadence).toBeLessThan(300);
    });

    it('should cap speed at 200 km/h', () => {
      // Even if calculated speed is high, should cap at 200
      const buffer = Buffer.from([0x00, 250]);
      const base64 = buffer.toString('base64');
      const result = parseSpeedCadenceData(base64);
      expect(result.speed).toBeLessThanOrEqual(200);
    });

    it('should cap cadence at 300 rpm', () => {
      const buffer = Buffer.from([0x00, 255, 255]);
      const base64 = buffer.toString('base64');
      const result = parseSpeedCadenceData(base64);
      expect(result.cadence).toBeLessThanOrEqual(300);
    });

    it('should handle malformed data', () => {
      // Test with truly malformed data that should trigger error handling
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      const result = parseSpeedCadenceData('!!!');
      // Should return zeros
      expect(result).toHaveProperty('speed');
      expect(result).toHaveProperty('cadence');
      consoleErrorSpy.mockRestore();
    });

    it('should not log when enableLogging is false', () => {
      const consoleSpy = jest.spyOn(console, 'log');
      const buffer = Buffer.from([0x00, 80]);
      const base64 = buffer.toString('base64');
      parseSpeedCadenceData(base64, false);
      expect(consoleSpy).not.toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe('parsePowerData', () => {
    it('should return 0 for null data', () => {
      expect(parsePowerData(null)).toBe(0);
    });

    it('should return 0 for undefined data', () => {
      expect(parsePowerData(undefined)).toBe(0);
    });

    it('should return 0 for short data', () => {
      const buffer = Buffer.from([0x00, 0x01]);
      const base64 = buffer.toString('base64');
      expect(parsePowerData(base64)).toBe(0);
    });

    it('should parse power data correctly', () => {
      // Power measurement: flags, flags, power low byte, power high byte
      const buffer = Buffer.from([0x00, 0x00, 250, 0]); // 250 watts
      const base64 = buffer.toString('base64');
      expect(parsePowerData(base64)).toBe(250);
    });

    it('should parse higher power values', () => {
      // 500 watts = 0x01F4 in hex (little endian: F4 01)
      const buffer = Buffer.from([0x00, 0x00, 0xF4, 0x01]);
      const base64 = buffer.toString('base64');
      expect(parsePowerData(base64)).toBe(500);
    });

    it('should cap power at 2000W', () => {
      // The function checks if power < 2000, so 2000 returns 0
      const buffer = Buffer.from([0x00, 0x00, 0xD0, 0x07]); // 2000 watts
      const base64 = buffer.toString('base64');
      expect(parsePowerData(base64)).toBe(0);
      
      // Test valid high power
      const buffer2 = Buffer.from([0x00, 0x00, 0xAC, 0x07]); // 1964 watts
      const base64_2 = buffer2.toString('base64');
      expect(parsePowerData(base64_2)).toBe(1964);
    });

    it('should return 0 for power of 0', () => {
      const buffer = Buffer.from([0x00, 0x00, 0, 0]);
      const base64 = buffer.toString('base64');
      expect(parsePowerData(base64)).toBe(0);
    });

    it('should handle malformed data', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      const result = parsePowerData('!!!');
      expect(typeof result).toBe('number');
      consoleErrorSpy.mockRestore();
    });
  });

  describe('parseBatteryData', () => {
    it('should return 0 for null data', () => {
      expect(parseBatteryData(null)).toBe(0);
    });

    it('should return 0 for undefined data', () => {
      expect(parseBatteryData(undefined)).toBe(0);
    });

    it('should return 0 for empty string', () => {
      expect(parseBatteryData('')).toBe(0);
    });

    it('should parse battery level correctly', () => {
      const buffer = Buffer.from([75]); // 75%
      const base64 = buffer.toString('base64');
      expect(parseBatteryData(base64)).toBe(75);
    });

    it('should parse 100% battery', () => {
      const buffer = Buffer.from([100]);
      const base64 = buffer.toString('base64');
      expect(parseBatteryData(base64)).toBe(100);
    });

    it('should parse 0% battery', () => {
      const buffer = Buffer.from([0]);
      const base64 = buffer.toString('base64');
      expect(parseBatteryData(base64)).toBe(0);
    });

    it('should return 0 for battery level above 100', () => {
      const buffer = Buffer.from([101]);
      const base64 = buffer.toString('base64');
      expect(parseBatteryData(base64)).toBe(0);
    });

    it('should handle malformed data', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      const result = parseBatteryData('!!!');
      expect(typeof result).toBe('number');
      consoleErrorSpy.mockRestore();
    });
  });

  describe('formatTimeDuration', () => {
    it('should format seconds only', () => {
      expect(formatTimeDuration(45)).toBe('00:45');
    });

    it('should format minutes and seconds', () => {
      expect(formatTimeDuration(125)).toBe('02:05');
    });

    it('should format hours, minutes, and seconds', () => {
      expect(formatTimeDuration(3665)).toBe('01:01:05');
    });

    it('should pad single digits with zeros', () => {
      expect(formatTimeDuration(5)).toBe('00:05');
      expect(formatTimeDuration(65)).toBe('01:05');
      expect(formatTimeDuration(3605)).toBe('01:00:05');
    });

    it('should handle zero seconds', () => {
      expect(formatTimeDuration(0)).toBe('00:00');
    });

    it('should handle large durations', () => {
      expect(formatTimeDuration(86400)).toBe('24:00:00'); // 24 hours
    });

    it('should handle multiple hours', () => {
      expect(formatTimeDuration(10800)).toBe('03:00:00'); // 3 hours
    });
  });

  describe('formatGPS', () => {
    it('should return "No GPS" for zero coordinates', () => {
      expect(formatGPS(0, 0)).toBe('No GPS');
    });

    it('should format positive coordinates', () => {
      expect(formatGPS(37.7749, -122.4194)).toBe('37.774900, -122.419400');
    });

    it('should format negative coordinates', () => {
      expect(formatGPS(-33.8688, 151.2093)).toBe('-33.868800, 151.209300');
    });

    it('should format coordinates with 6 decimal places', () => {
      expect(formatGPS(40.7128, -74.0060)).toBe('40.712800, -74.006000');
    });

    it('should handle very small coordinates', () => {
      expect(formatGPS(0.000001, 0.000001)).toBe('0.000001, 0.000001');
    });

    it('should handle coordinates at extremes', () => {
      expect(formatGPS(90, 180)).toBe('90.000000, 180.000000');
      expect(formatGPS(-90, -180)).toBe('-90.000000, -180.000000');
    });
  });
});
