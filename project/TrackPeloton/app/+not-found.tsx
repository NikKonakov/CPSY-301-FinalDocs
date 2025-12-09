/**
 * @file 404 Not Found Screen
 * @description Displays error page for undefined/non-existent routes
 *
 * Features:
 * - User-friendly error message
 * - Navigation link back to home screen
 * - Themed components for consistent styling
 *
 * @module app/+not-found
 */

import { Link, Stack } from 'expo-router';
import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';

/**
 * Not Found Screen Component
 * Displayed when user navigates to an undefined route
 *
 * @returns {JSX.Element} 404 error page with home navigation link
 */
export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Oops!' }} />
      <ThemedView style={styles.container}>
        <ThemedText type="title">This screen does not exist.</ThemedText>
        <Link href="/" style={styles.link}>
          <ThemedText type="link">Go to home screen!</ThemedText>
        </Link>
      </ThemedView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  link: {
    marginTop: 15,
    paddingVertical: 15,
  },
});
