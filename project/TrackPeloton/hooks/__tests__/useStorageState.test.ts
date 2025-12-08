import { renderHook, act } from '@testing-library/react-hooks';
import { useStorageState } from '../useStorageState';
import * as SecureStore from 'expo-secure-store';

// Mock expo-secure-store
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

// Mock react-native Platform
let mockPlatform = 'ios';
jest.mock('react-native', () => ({
  Platform: {
    get OS() {
      return mockPlatform;
    },
  },
}));

describe('useStorageState', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPlatform = 'ios';
  });

  describe('native platform (iOS/Android)', () => {
    it('should initialize with loading state', () => {
      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);

      const { result } = renderHook(() => useStorageState('test-key'));

      expect(result.current[0][0]).toBe(true); // isLoading
      expect(result.current[0][1]).toBe(null); // value
    });

    it('should call SecureStore.getItemAsync on mount', () => {
      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);

      renderHook(() => useStorageState('test-key'));

      expect(SecureStore.getItemAsync).toHaveBeenCalledWith('test-key');
    });
  });

  describe('web platform', () => {
    beforeEach(() => {
      mockPlatform = 'web';
      // Mock localStorage
      const localStorageMock = {
        getItem: jest.fn(),
        setItem: jest.fn(),
        removeItem: jest.fn(),
        clear: jest.fn(),
        length: 0,
        key: jest.fn(),
      };
      Object.defineProperty(window, 'localStorage', {
        value: localStorageMock,
        writable: true,
      });
    });

    it('should call localStorage.getItem on web', () => {
      (window.localStorage.getItem as jest.Mock).mockReturnValue(null);

      renderHook(() => useStorageState('test-key'));

      expect(window.localStorage.getItem).toHaveBeenCalledWith('test-key');
    });
  });

  describe('return value structure', () => {
    it('should return tuple with correct structure', () => {
      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);

      const { result } = renderHook(() => useStorageState('test-key'));

      // Should return [[isLoading, value], setter]
      expect(Array.isArray(result.current)).toBe(true);
      expect(result.current[0].length).toBe(2);
      expect(typeof result.current[1]).toBe('function');
    });
  });
});
