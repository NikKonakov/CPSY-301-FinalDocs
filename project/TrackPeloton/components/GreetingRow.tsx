/**
 * GreetingRow component - Displays personalized greeting with user menu
 * 
 * Shows a welcome message with the user's name and provides access to the user menu.
 * Used in home screens to create a personalized experience.
 * Integrates with SmartMessageDisplayer for dynamic greeting messages.
 * 
 * @component
 */

import { SmartMessageDisplayer } from '@/components/ui/SmartMessageDisplayer';
import React from 'react';
import { Text, View } from 'react-native';
import { UserMenu } from './user-menu-TP-APP';

/**
 * Props for GreetingRow component
 * 
 * @interface Props
 * @property {string | null} name - User's display name
 * @property {string | null} [photo] - User's profile photo URL (currently unused)
 * @property {string} greeting - Greeting message (e.g., "Good morning!", "Welcome back!")
 * @property {boolean} isDark - Whether dark theme is active
 */
type Props = {
  name: string | null;
  photo?: string | null;
  greeting: string;
};

/**
 * GreetingRow - Renders a greeting message with user menu
 * 
 * @param {Props & { isDark: boolean }} props - Component props
 * @returns {JSX.Element} Greeting row with message and menu
 * 
 * @example
 * ```tsx
 * <GreetingRow 
 *   name="John Doe" 
 *   greeting="Good morning!" 
 *   isDark={false}
 * />
 * ```
 */
export default function GreetingRow({ name, greeting, isDark }: Props & { isDark: boolean }) {
  const safeGreeting = String(greeting || 'Welcome!');

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <View style={{ flex: 1 }}>
        <SmartMessageDisplayer name={name ?? ''} isDark={isDark} />
        <Text style={{ fontSize: 14, color: isDark ? '#d1d5db' : '#6b7280' }}>{safeGreeting}</Text>
      </View>
      <UserMenu />
    </View>
  );
}
