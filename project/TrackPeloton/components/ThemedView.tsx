/**
 * ThemedView component - View component with automatic theme-aware background color
 * 
 * Provides consistent background styling across light and dark themes.
 * Automatically applies the correct background color based on the current theme.
 * 
 * @component
 */

import { View, type ViewProps } from 'react-native';

import { useThemeColor } from '@/hooks/useThemeColor';

/**
 * Props for ThemedView component
 * 
 * @interface ThemedViewProps
 * @extends ViewProps
 * @property {string} [lightColor] - Custom background color for light theme
 * @property {string} [darkColor] - Custom background color for dark theme
 */
export type ThemedViewProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
};

/**
 * ThemedView - Renders a view with theme-aware background color
 * 
 * @param {ThemedViewProps} props - Component props
 * @returns {JSX.Element} Themed view element
 * 
 * @example
 * ```tsx
 * <ThemedView style={{ padding: 20 }}>
 *   <ThemedText>Content with themed background</ThemedText>
 * </ThemedView>
 * 
 * <ThemedView lightColor="#f0f0f0" darkColor="#1a1a1a">
 *   <ThemedText>Custom themed background</ThemedText>
 * </ThemedView>
 * ```
 */
export function ThemedView({ style, lightColor, darkColor, ...otherProps }: ThemedViewProps) {
  const backgroundColor = useThemeColor({ light: lightColor, dark: darkColor }, 'background');

  return <View style={[{ backgroundColor }, style]} {...otherProps} />;
}
