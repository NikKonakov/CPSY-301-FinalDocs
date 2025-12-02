/**
 * Custom React hook for retrieving theme-aware colors.
 *
 * Automatically returns the appropriate color based on the current color scheme
 * (light or dark mode). Supports prop-based color overrides and falls back to
 * theme-defined colors from the Colors constant.
 *
 * @param {Object} props - Color overrides for light and dark modes
 * @param {string} [props.light] - Optional color override for light mode
 * @param {string} [props.dark] - Optional color override for dark mode
 * @param {string} colorName - The name of the color from the Colors constant
 *
 * @returns {string} The resolved color value for the current theme
 *
 * @example
 * ```tsx
 * import { useThemeColor } from '@/hooks/useThemeColor';
 *
 * function ThemedText({ lightColor, darkColor, style, ...props }) {
 *   const color = useThemeColor(
 *     { light: lightColor, dark: darkColor },
 *     'text'
 *   );
 *
 *   return <Text style={[{ color }, style]} {...props} />;
 * }
 *
 * // Usage with override
 * <ThemedText lightColor="#000" darkColor="#fff">
 *   This text adapts to theme
 * </ThemedText>
 *
 * // Usage with default theme colors
 * <ThemedText>This uses theme default colors</ThemedText>
 * ```
 *
 * @example
 * ```tsx
 * function CustomButton() {
 *   const backgroundColor = useThemeColor({}, 'background');
 *   const textColor = useThemeColor({}, 'text');
 *
 *   return (
 *     <View style={{ backgroundColor }}>
 *       <Text style={{ color: textColor }}>Themed Button</Text>
 *     </View>
 *   );
 * }
 * ```
 *
 * @remarks
 * - Automatically responds to system theme changes
 * - Props override theme defaults when provided
 * - Falls back to Colors constant for undefined props
 * - Useful for creating theme-aware components
 * - Works with both iOS and Android automatic theme switching
 *
 * Resolution Order:
 * 1. Check props.light or props.dark (based on current theme)
 * 2. Fall back to Colors.light[colorName] or Colors.dark[colorName]
 *
 * @see {@link https://docs.expo.dev/guides/color-schemes/ Expo Color Schemes Guide}
 */

import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';

export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof typeof Colors.light & keyof typeof Colors.dark
) {
  const theme = useColorScheme() ?? 'light';
  const colorFromProps = props[theme];

  if (colorFromProps) {
    return colorFromProps;
  } else {
    return Colors[theme][colorName];
  }
}
