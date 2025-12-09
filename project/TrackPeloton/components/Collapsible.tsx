/**
 * Collapsible component - Expandable/collapsible content container
 * 
 * A themed accordion-style component that shows/hides content on tap.
 * Features:
 * - Animated chevron icon that rotates when expanded
 * - Theme-aware styling (light/dark mode)
 * - Smooth expand/collapse interaction
 * - Accessible with clear visual states
 * 
 * Commonly used in settings, FAQ sections, or any expandable content areas.
 * 
 * @component
 */

import { PropsWithChildren, useState } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';

/**
 * Collapsible - Renders an expandable content section with title
 * 
 * @param {PropsWithChildren & { title: string }} props - Component props
 * @param {string} props.title - Heading text shown in the collapsed state
 * @param {React.ReactNode} props.children - Content shown when expanded
 * @returns {JSX.Element} Collapsible section with title and expandable content
 * 
 * @example
 * ```tsx
 * <Collapsible title="Advanced Settings">
 *   <Text>Privacy controls</Text>
 *   <Text>Data synchronization</Text>
 *   <Text>Notifications preferences</Text>
 * </Collapsible>
 * 
 * <Collapsible title="How to track a session?">
 *   <Text>1. Connect your sensors via Bluetooth</Text>
 *   <Text>2. Start the session from your calendar</Text>
 *   <Text>3. Monitor your metrics in real-time</Text>
 * </Collapsible>
 * ```
 */
export function Collapsible({ children, title }: PropsWithChildren & { title: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const theme = useColorScheme() ?? 'light';

  return (
    <ThemedView>
      <TouchableOpacity
        style={styles.heading}
        onPress={() => setIsOpen((value) => !value)}
        activeOpacity={0.8}
      >
        <IconSymbol
          name="chevron.right"
          size={18}
          weight="medium"
          color={theme === 'light' ? Colors.light.icon : Colors.dark.icon}
          style={{ transform: [{ rotate: isOpen ? '90deg' : '0deg' }] }}
        />

        <ThemedText type="defaultSemiBold">{title}</ThemedText>
      </TouchableOpacity>
      {isOpen && <ThemedView style={styles.content}>{children}</ThemedView>}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  content: {
    marginTop: 6,
    marginLeft: 24,
  },
});
