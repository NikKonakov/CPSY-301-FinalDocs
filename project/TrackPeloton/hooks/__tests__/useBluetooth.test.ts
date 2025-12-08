import { renderHook, act } from '@testing-library/react-hooks';
import { useBluetooth } from '../useBluetooth';
import { Platform } from 'react-native';

// Mock react-native modules
jest.mock('react-native', () => ({
  Platform: {
    OS: 'android',
    Version: 33,
  },
  Alert: {
    alert: jest.fn(),
  },
  PermissionsAndroid: {
    PERMISSIONS: {
      BLUETOOTH_SCAN: 'android.permission.BLUETOOTH_SCAN',
      BLUETOOTH_CONNECT: 'android.permission.BLUETOOTH_CONNECT',
      ACCESS_FINE_LOCATION: 'android.permission.ACCESS_FINE_LOCATION',
    },
    RESULTS: {
      GRANTED: 'granted',
      DENIED: 'denied',
      NEVER_ASK_AGAIN: 'never_ask_again',
    },
    requestMultiple: jest.fn(),
  },
}));

// Mock BLE manager
jest.mock('react-native-ble-plx', () => ({
  BleManager: jest.fn().mockImplementation(() => ({
    destroy: jest.fn(),
    startDeviceScan: jest.fn(),
    stopDeviceScan: jest.fn(),
    connectToDevice: jest.fn(),
    isDeviceConnected: jest.fn(),
    cancelDeviceConnection: jest.fn(),
    connectedDevices: jest.fn(() => Promise.resolve([])),
  })),
}));

// Mock Sentry
jest.mock('@sentry/react-native', () => ({
  captureException: jest.fn(),
  captureMessage: jest.fn(),
}));

describe('useBluetooth', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with default values', () => {
    const { result } = renderHook(() => useBluetooth());

    expect(result.current.devices).toEqual([]);
    expect(result.current.connectedDevices).toEqual([]);
    expect(result.current.isScanning).toBe(false);
    expect(result.current.permissionsGranted).toBe(false);
  });

  it('should have a bleManagerRef', () => {
    const { result } = renderHook(() => useBluetooth());

    expect(result.current.bleManagerRef).toBeDefined();
    expect(result.current.bleManagerRef.current).toBeDefined();
  });

  it('should provide scanForDevices function', () => {
    const { result } = renderHook(() => useBluetooth());

    expect(typeof result.current.scanForDevices).toBe('function');
  });

  it('should provide stopScan function', () => {
    const { result } = renderHook(() => useBluetooth());

    expect(typeof result.current.stopScan).toBe('function');
  });

  it('should provide connectToDevice function', () => {
    const { result } = renderHook(() => useBluetooth());

    expect(typeof result.current.connectToDevice).toBe('function');
  });

  it('should provide disconnectDevice function', () => {
    const { result } = renderHook(() => useBluetooth());

    expect(typeof result.current.disconnectDevice).toBe('function');
  });

  it('should provide disconnectAllDevices function', () => {
    const { result } = renderHook(() => useBluetooth());

    expect(typeof result.current.disconnectAllDevices).toBe('function');
  });

  it('should maintain devices state', () => {
    const { result } = renderHook(() => useBluetooth());

    expect(Array.isArray(result.current.devices)).toBe(true);
  });

  it('should maintain connectedDevices state', () => {
    const { result } = renderHook(() => useBluetooth());

    expect(Array.isArray(result.current.connectedDevices)).toBe(true);
  });

  it('should initialize isScanning as false', () => {
    const { result } = renderHook(() => useBluetooth());

    expect(result.current.isScanning).toBe(false);
  });

  it('should handle iOS platform', () => {
    (Platform as any).OS = 'ios';

    const { result } = renderHook(() => useBluetooth());

    expect(result.current).toBeDefined();
    expect(result.current.devices).toEqual([]);
  });

  it('should handle Android platform', () => {
    (Platform as any).OS = 'android';

    const { result } = renderHook(() => useBluetooth());

    expect(result.current).toBeDefined();
    expect(result.current.devices).toEqual([]);
  });
});
