/**
 * HapticTab component - Tab bar button with haptic feedback
 * 
 * Wraps tab bar buttons to provide tactile feedback on iOS devices when pressed.
 * Uses Expo's Haptics API to create a light impact feedback, enhancing the user experience
 * by providing physical feedback for tab navigation interactions.
 * 
 * Only triggers haptic feedback on iOS devices.
 * 
 * @component
 */

import { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import { PlatformPressable } from '@react-navigation/elements';
import * as Haptics from 'expo-haptics';

/**
 * HapticTab - Tab button with iOS haptic feedback
 * 
 * @param {BottomTabBarButtonProps} props - Button props from React Navigation
 * @returns {JSX.Element} Pressable tab button with haptic feedback
 * 
 * @example
 * ```tsx
 * // Used in tab navigator configuration
 * <Tab.Navigator
 *   screenOptions={{
 *     tabBarButton: HapticTab,
 *   }}
 * >
 *   <Tab.Screen name="Home" component={HomeScreen} />
 * </Tab.Navigator>
 * ```
 */
export function HapticTab(props: BottomTabBarButtonProps) {
  return (
    <PlatformPressable
      {...props}
      onPressIn={(ev) => {
        if (process.env.EXPO_OS === 'ios') {
          // Add a soft haptic feedback when pressing down on the tabs.
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        props.onPressIn?.(ev);
      }}
    />
  );
}
