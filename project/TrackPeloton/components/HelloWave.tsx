/**
 * HelloWave component - Animated waving hand emoji
 * 
 * A friendly, eye-catching animated element that:
 * - Displays a waving hand emoji (👋)
 * - Animates with a rotation effect
 * - Repeats the wave animation 4 times
 * - Uses React Native Reanimated for smooth performance
 * 
 * Commonly used in welcome screens and greeting messages to add personality
 * and warmth to the user interface.
 * 
 * @component
 */

import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/ThemedText';

/**
 * HelloWave - Renders an animated waving hand emoji
 * 
 * Animation sequence:
 * 1. Rotates to 25 degrees in 150ms
 * 2. Rotates back to 0 degrees in 150ms
 * 3. Repeats 4 times
 * 
 * @returns {JSX.Element} Animated wave emoji
 * 
 * @example
 * ```tsx
 * <View style={{ flexDirection: 'row', alignItems: 'center' }}>
 *   <Text>Hello there!</Text>
 *   <HelloWave />
 * </View>
 * ```
 */
export function HelloWave() {
  const rotationAnimation = useSharedValue(0);

  useEffect(() => {
    rotationAnimation.value = withRepeat(
      withSequence(withTiming(25, { duration: 150 }), withTiming(0, { duration: 150 })),
      4 // Run the animation 4 times
    );
  }, [rotationAnimation]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotationAnimation.value}deg` }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <ThemedText style={styles.text}>👋</ThemedText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  text: {
    fontSize: 28,
    lineHeight: 32,
    marginTop: -6,
  },
});
