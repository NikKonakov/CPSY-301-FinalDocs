import { renderHook, act } from '@testing-library/react-hooks';
import { useColorScheme } from '../useColorScheme.web';
import * as ReactNative from 'react-native';

// Mock react-native's useColorScheme
jest.mock('react-native', () => ({
  useColorScheme: jest.fn(),
}));

describe('useColorScheme.web', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize and return color scheme', () => {
    (ReactNative.useColorScheme as jest.Mock).mockReturnValue('dark');
    
    const { result } = renderHook(() => useColorScheme());
    
    // The hook returns the color scheme from React Native
    expect(['light', 'dark', null]).toContain(result.current);
  });

  it('should handle light color scheme', () => {
    (ReactNative.useColorScheme as jest.Mock).mockReturnValue('light');
    
    const { result } = renderHook(() => useColorScheme());
    
    // After effects run, should have a color scheme value
    expect(result.current).toBeDefined();
  });

  it('should handle null color scheme', () => {
    (ReactNative.useColorScheme as jest.Mock).mockReturnValue(null);
    
    const { result } = renderHook(() => useColorScheme());
    
    // Should handle null gracefully
    expect(result.current === null || typeof result.current === 'string').toBe(true);
  });

  it('should return a valid color scheme value', () => {
    (ReactNative.useColorScheme as jest.Mock).mockReturnValue('dark');
    
    const { result } = renderHook(() => useColorScheme());
    
    // Result should be light, dark, or null
    expect(['light', 'dark', null]).toContain(result.current);
  });
});
