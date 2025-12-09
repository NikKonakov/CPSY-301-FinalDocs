/**
 * ThemedText component - Text component with automatic theme-aware color handling
 * 
 * Provides consistent text styling across light and dark themes with predefined text types:
 * - default: Regular text (16px, line height 24)
 * - title: Large heading text (32px, bold)
 * - defaultSemiBold: Semi-bold regular text (16px, weight 600)
 * - subtitle: Medium heading text (20px, bold)
 * - link: Hyperlink styled text (16px, blue color)
 * 
 * @component
 */

import { StyleSheet, Text, type TextProps } from 'react-native';

import { useThemeColor } from '@/hooks/useThemeColor';

/**
 * Props for ThemedText component
 * 
 * @interface ThemedTextProps
 * @extends TextProps
 * @property {string} [lightColor] - Custom text color for light theme
 * @property {string} [darkColor] - Custom text color for dark theme
 * @property {'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link'} [type] - Predefined text style type
 */
export type ThemedTextProps = TextProps & {
  lightColor?: string;
  darkColor?: string;
  type?: 'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link';
};

/**
 * ThemedText - Renders theme-aware text with predefined styling options
 * 
 * @param {ThemedTextProps} props - Component props
 * @returns {JSX.Element} Themed text element
 * 
 * @example
 * ```tsx
 * <ThemedText type="title">Welcome to TrackPeloton</ThemedText>
 * <ThemedText type="subtitle">Performance Metrics</ThemedText>
 * <ThemedText type="link">View Details</ThemedText>
 * <ThemedText lightColor="#333" darkColor="#fff">Custom colored text</ThemedText>
 * ```
 */
export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = 'default',
  ...rest
}: ThemedTextProps) {
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');

  return (
    <Text
      style={[
        { color },
        type === 'default' ? styles.default : undefined,
        type === 'title' ? styles.title : undefined,
        type === 'defaultSemiBold' ? styles.defaultSemiBold : undefined,
        type === 'subtitle' ? styles.subtitle : undefined,
        type === 'link' ? styles.link : undefined,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  default: {
    fontSize: 16,
    lineHeight: 24,
  },
  defaultSemiBold: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  link: {
    lineHeight: 30,
    fontSize: 16,
    color: '#0a7ea4',
  },
});
