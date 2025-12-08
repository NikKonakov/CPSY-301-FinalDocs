import { renderHook } from '@testing-library/react-hooks';
import { useThemeColor } from '../useThemeColor';
import * as useColorSchemeModule from '../useColorScheme';

// Mock useColorScheme
jest.mock('../useColorScheme');

// Mock Colors constant
jest.mock('@/constants/Colors', () => ({
  Colors: {
    light: {
      text: '#000000',
      background: '#FFFFFF',
      tint: '#0000FF',
      icon: '#333333',
      tabIconDefault: '#AAAAAA',
      tabIconSelected: '#0000FF',
    },
    dark: {
      text: '#FFFFFF',
      background: '#000000',
      tint: '#00FF00',
      icon: '#CCCCCC',
      tabIconDefault: '#555555',
      tabIconSelected: '#00FF00',
    },
  },
}));

describe('useThemeColor', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return light color when theme is light and no props provided', () => {
    (useColorSchemeModule.useColorScheme as jest.Mock).mockReturnValue('light');

    const { result } = renderHook(() => useThemeColor({}, 'text'));

    expect(result.current).toBe('#000000');
  });

  it('should return dark color when theme is dark and no props provided', () => {
    (useColorSchemeModule.useColorScheme as jest.Mock).mockReturnValue('dark');

    const { result } = renderHook(() => useThemeColor({}, 'text'));

    expect(result.current).toBe('#FFFFFF');
  });

  it('should return light prop override when theme is light', () => {
    (useColorSchemeModule.useColorScheme as jest.Mock).mockReturnValue('light');

    const { result } = renderHook(() =>
      useThemeColor({ light: '#FF0000', dark: '#00FF00' }, 'text')
    );

    expect(result.current).toBe('#FF0000');
  });

  it('should return dark prop override when theme is dark', () => {
    (useColorSchemeModule.useColorScheme as jest.Mock).mockReturnValue('dark');

    const { result } = renderHook(() =>
      useThemeColor({ light: '#FF0000', dark: '#00FF00' }, 'text')
    );

    expect(result.current).toBe('#00FF00');
  });

  it('should fallback to light theme when useColorScheme returns null', () => {
    (useColorSchemeModule.useColorScheme as jest.Mock).mockReturnValue(null);

    const { result } = renderHook(() => useThemeColor({}, 'text'));

    expect(result.current).toBe('#000000');
  });

  it('should work with different color names', () => {
    (useColorSchemeModule.useColorScheme as jest.Mock).mockReturnValue('light');

    const { result: resultBg } = renderHook(() => useThemeColor({}, 'background'));
    const { result: resultTint } = renderHook(() => useThemeColor({}, 'tint'));
    const { result: resultIcon } = renderHook(() => useThemeColor({}, 'icon'));

    expect(resultBg.current).toBe('#FFFFFF');
    expect(resultTint.current).toBe('#0000FF');
    expect(resultIcon.current).toBe('#333333');
  });

  it('should prioritize props over theme defaults', () => {
    (useColorSchemeModule.useColorScheme as jest.Mock).mockReturnValue('light');

    const { result } = renderHook(() =>
      useThemeColor({ light: '#CUSTOM' }, 'text')
    );

    expect(result.current).toBe('#CUSTOM');
  });

  it('should handle partial props (only light)', () => {
    (useColorSchemeModule.useColorScheme as jest.Mock).mockReturnValue('light');

    const { result } = renderHook(() =>
      useThemeColor({ light: '#CUSTOM' }, 'text')
    );

    expect(result.current).toBe('#CUSTOM');
  });

  it('should handle partial props (only dark)', () => {
    (useColorSchemeModule.useColorScheme as jest.Mock).mockReturnValue('dark');

    const { result } = renderHook(() =>
      useThemeColor({ dark: '#CUSTOM' }, 'text')
    );

    expect(result.current).toBe('#CUSTOM');
  });

  it('should use theme default when dark prop is missing and theme is dark', () => {
    (useColorSchemeModule.useColorScheme as jest.Mock).mockReturnValue('dark');

    const { result } = renderHook(() =>
      useThemeColor({ light: '#CUSTOM' }, 'text')
    );

    expect(result.current).toBe('#FFFFFF'); // Dark theme default
  });
});
