/**
 * @fileoverview Athlete Home Stack Layout - Navigation wrapper for home section
 *
 * Simple stack navigator that wraps home screens (dashboard, weekly goal)
 * PortalHost enables modal overlays and dropdowns to render above navigation
 */

import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';

/**
 * HomeLayout - Stack navigation wrapper for athlete home screens
 *
 * Screens:
 * - index.tsx: Athlete dashboard with upcoming sessions
 * - weeklyGoal.tsx: Weekly goal setting
 *
 * @returns {JSX.Element} Stack navigator with PortalHost for overlays
 */
export default function HomeLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <PortalHost /> {/* Enables modals/dropdowns to overlay the stack */}
    </>
  );
}
