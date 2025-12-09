/**
 * LiveSessionHeader component - Header for live tracking session display
 * 
 * Shows the current session title and connection status badge.
 * Used at the top of live tracking screens to provide context about:
 * - Which session is being tracked
 * - Current connection status to BLE devices
 * 
 * @component
 */

import React from 'react';
import { Text, View } from 'react-native';
import StatusBadge from './StatusBadge';

/**
 * Props for LiveSessionHeader component
 * 
 * @interface Props
 * @property {string} sessionTitle - Title of the session being tracked
 * @property {'connected' | 'connecting' | 'disconnected'} trackingStatus - Current device connection status
 */
type Props = {
  sessionTitle: string;
  trackingStatus: 'connected' | 'connecting' | 'disconnected';
};

/**
 * LiveSessionHeader - Renders session title with status badge
 * 
 * @param {Props} props - Component props
 * @returns {JSX.Element} Header with session title and status
 * 
 * @example
 * ```tsx
 * <LiveSessionHeader 
 *   sessionTitle="Morning Interval Training"
 *   trackingStatus="connected"
 * />
 * ```
 */
export default function LiveSessionHeader({ sessionTitle, trackingStatus }: Props) {
  return (
    <View className="mb-3">
      <View className="flex-row items-center justify-between">
        <Text className="text-xl font-extrabold text-neutral-800">Current Session</Text>
        <StatusBadge status={trackingStatus} />
      </View>
      <Text className="mt-1 text-[12px] text-neutral-500">{sessionTitle}</Text>
    </View>
  );
}
