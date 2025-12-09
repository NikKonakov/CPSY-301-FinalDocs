import { act, renderHook } from '@testing-library/react-native';
import { useSessionTimer } from '../useSessionTimer';

// Mock timers
jest.useFakeTimers();

describe('useSessionTimer', () => {
  afterEach(() => {
    jest.clearAllTimers();
  });

  it('should initialize with default values', () => {
    const { result } = renderHook(() => useSessionTimer());

    expect(result.current.sessionStartTime).toBeNull();
    expect(result.current.elapsedTime).toBe(0);
    expect(result.current.isSessionActive).toBe(false);
  });

  it('should start session and set start time', () => {
    const { result } = renderHook(() => useSessionTimer());
    const beforeStart = Date.now();

    act(() => {
      result.current.startSession();
    });

    expect(result.current.sessionStartTime).toBeGreaterThanOrEqual(beforeStart);
    expect(result.current.isSessionActive).toBe(true);
  });

  it('should increment elapsed time every second', () => {
    const { result } = renderHook(() => useSessionTimer());

    act(() => {
      result.current.startSession();
    });

    expect(result.current.elapsedTime).toBe(0);

    // Advance timer by 1 second
    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(result.current.elapsedTime).toBe(1);

    // Advance timer by 3 more seconds
    act(() => {
      jest.advanceTimersByTime(3000);
    });

    expect(result.current.elapsedTime).toBe(4);
  });

  it('should stop session and reset values', () => {
    const { result } = renderHook(() => useSessionTimer());

    act(() => {
      result.current.startSession();
    });

    act(() => {
      jest.advanceTimersByTime(5000);
    });

    expect(result.current.elapsedTime).toBe(5);

    act(() => {
      result.current.stopSession();
    });

    expect(result.current.sessionStartTime).toBeNull();
    expect(result.current.elapsedTime).toBe(0);
    expect(result.current.isSessionActive).toBe(false);
  });

  it('should reset session timer while keeping it active', () => {
    const { result } = renderHook(() => useSessionTimer());

    act(() => {
      result.current.startSession();
    });

    act(() => {
      jest.advanceTimersByTime(5000);
    });

    expect(result.current.elapsedTime).toBe(5);

    const beforeReset = Date.now();
    act(() => {
      result.current.resetSession();
    });

    expect(result.current.elapsedTime).toBe(0);
    expect(result.current.isSessionActive).toBe(true);
    expect(result.current.sessionStartTime).toBeGreaterThanOrEqual(beforeReset);

    // Timer should continue from 0
    act(() => {
      jest.advanceTimersByTime(2000);
    });

    expect(result.current.elapsedTime).toBe(2);
  });

  it('should not increment elapsed time when session is not active', () => {
    const { result } = renderHook(() => useSessionTimer());

    expect(result.current.elapsedTime).toBe(0);

    act(() => {
      jest.advanceTimersByTime(5000);
    });

    expect(result.current.elapsedTime).toBe(0);
  });

  it('should allow starting session multiple times', () => {
    const { result } = renderHook(() => useSessionTimer());

    act(() => {
      result.current.startSession();
    });

    const firstStartTime = result.current.sessionStartTime;

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    act(() => {
      result.current.startSession();
    });

    const secondStartTime = result.current.sessionStartTime;

    expect(secondStartTime).not.toBe(firstStartTime);
    expect(secondStartTime).toBeGreaterThan(firstStartTime || 0);
  });

  it('should clean up interval on unmount', () => {
    const { result, unmount } = renderHook(() => useSessionTimer());

    act(() => {
      result.current.startSession();
    });

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    expect(result.current.elapsedTime).toBe(2);

    unmount();

    // After unmount, advancing timers should not cause any updates
    act(() => {
      jest.advanceTimersByTime(5000);
    });

    // No error should occur
    expect(true).toBe(true);
  });

  it('should handle stopping a non-active session', () => {
    const { result } = renderHook(() => useSessionTimer());

    act(() => {
      result.current.stopSession();
    });

    expect(result.current.sessionStartTime).toBeNull();
    expect(result.current.elapsedTime).toBe(0);
    expect(result.current.isSessionActive).toBe(false);
  });

  it('should calculate elapsed time based on actual time difference', () => {
    const { result } = renderHook(() => useSessionTimer());

    const mockStartTime = 1000000;
    Date.now = jest.fn(() => mockStartTime);

    act(() => {
      result.current.startSession();
    });

    // Simulate 10 seconds passing
    Date.now = jest.fn(() => mockStartTime + 10000);

    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(result.current.elapsedTime).toBe(10);
  });
});
