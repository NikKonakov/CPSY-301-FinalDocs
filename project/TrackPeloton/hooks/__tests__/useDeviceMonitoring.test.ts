import { act, renderHook } from '@testing-library/react-native';
import { useDeviceMonitoring } from '../useDeviceMonitoring';

// Mock BLE data parsers
jest.mock('@/_utils/bleDataParsers', () => ({
  parseHeartRateData: jest.fn(() => 75),
  parseSpeedCadenceData: jest.fn(() => ({ speed: 25, cadence: 85 })),
  parsePowerData: jest.fn(() => 200),
}));

// Mock Sentry
jest.mock('@sentry/react-native', () => ({
  captureException: jest.fn(),
  captureMessage: jest.fn(),
}));

// Mock Alert
jest.mock('react-native', () => ({
  Alert: {
    alert: jest.fn(),
  },
}));

describe('useDeviceMonitoring', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with default live data values', () => {
    const { result } = renderHook(() => useDeviceMonitoring());

    expect(result.current.liveData).toEqual({
      heartRate: 0,
      cadence: 0,
      power: 0,
      speed: 0,
      timeDuration: 0,
    });
  });

  it('should provide startDeviceMonitoring function', () => {
    const { result } = renderHook(() => useDeviceMonitoring());

    expect(typeof result.current.startDeviceMonitoring).toBe('function');
  });

  it('should provide resetLiveData function', () => {
    const { result } = renderHook(() => useDeviceMonitoring());

    expect(typeof result.current.resetLiveData).toBe('function');
  });

  it('should provide updateTimeDuration function', () => {
    const { result } = renderHook(() => useDeviceMonitoring());

    expect(typeof result.current.updateTimeDuration).toBe('function');
  });

  it('should reset live data to zeros', () => {
    const { result } = renderHook(() => useDeviceMonitoring());

    act(() => {
      result.current.resetLiveData();
    });

    expect(result.current.liveData).toEqual({
      heartRate: 0,
      cadence: 0,
      power: 0,
      speed: 0,
      timeDuration: 0,
    });
  });

  it('should update time duration', () => {
    const { result } = renderHook(() => useDeviceMonitoring());

    act(() => {
      result.current.updateTimeDuration(120);
    });

    expect(result.current.liveData.timeDuration).toBe(120);
  });

  it('should maintain other values when updating time duration', () => {
    const { result } = renderHook(() => useDeviceMonitoring());

    act(() => {
      result.current.updateTimeDuration(60);
    });

    expect(result.current.liveData.heartRate).toBe(0);
    expect(result.current.liveData.cadence).toBe(0);
    expect(result.current.liveData.power).toBe(0);
    expect(result.current.liveData.speed).toBe(0);
    expect(result.current.liveData.timeDuration).toBe(60);
  });

  it('should handle multiple time duration updates', () => {
    const { result } = renderHook(() => useDeviceMonitoring());

    act(() => {
      result.current.updateTimeDuration(30);
    });
    expect(result.current.liveData.timeDuration).toBe(30);

    act(() => {
      result.current.updateTimeDuration(60);
    });
    expect(result.current.liveData.timeDuration).toBe(60);

    act(() => {
      result.current.updateTimeDuration(90);
    });
    expect(result.current.liveData.timeDuration).toBe(90);
  });

  it('should reset after data was set', () => {
    const { result } = renderHook(() => useDeviceMonitoring());

    act(() => {
      result.current.updateTimeDuration(150);
    });

    expect(result.current.liveData.timeDuration).toBe(150);

    act(() => {
      result.current.resetLiveData();
    });

    expect(result.current.liveData).toEqual({
      heartRate: 0,
      cadence: 0,
      power: 0,
      speed: 0,
      timeDuration: 0,
    });
  });

  it('should have all required liveData fields', () => {
    const { result } = renderHook(() => useDeviceMonitoring());

    expect(result.current.liveData).toHaveProperty('heartRate');
    expect(result.current.liveData).toHaveProperty('cadence');
    expect(result.current.liveData).toHaveProperty('power');
    expect(result.current.liveData).toHaveProperty('speed');
    expect(result.current.liveData).toHaveProperty('timeDuration');
  });

  it('should handle zero time duration', () => {
    const { result } = renderHook(() => useDeviceMonitoring());

    act(() => {
      result.current.updateTimeDuration(0);
    });

    expect(result.current.liveData.timeDuration).toBe(0);
  });

  it('should handle large time duration values', () => {
    const { result } = renderHook(() => useDeviceMonitoring());

    act(() => {
      result.current.updateTimeDuration(3600);
    });

    expect(result.current.liveData.timeDuration).toBe(3600);
  });
});
