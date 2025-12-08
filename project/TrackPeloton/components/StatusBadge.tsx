/**
 * StatusBadge component - Displays connection status with color-coded badge
 * 
 * Used in live tracking screens to show the current connection status of BLE devices.
 * Provides visual feedback with different colors for each status:
 * - Connected: Green (#468189)
 * - Connecting: Light blue (#7BA5AB)
 * - Disconnected: Red (#ED6C6C)
 * 
 * @component
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

/**
 * Props for StatusBadge component
 * 
 * @interface Props
 * @property {string} [label='Live Tracking'] - Label text shown before status
 * @property {'connected' | 'connecting' | 'disconnected'} [status='disconnected'] - Current connection status
 */
type Props = {
  label?: string;
  status?: 'connected' | 'connecting' | 'disconnected';
};

/**
 * StatusBadge - Renders a color-coded status badge
 * 
 * @param {Props} props - Component props
 * @returns {JSX.Element} Status badge with label and colored background
 * 
 * @example
 * ```tsx
 * <StatusBadge status="connected" />
 * <StatusBadge label="Heart Rate Monitor" status="connecting" />
 * <StatusBadge label="Power Meter" status="disconnected" />
 * ```
 */
export default function StatusBadge({ label = 'Live Tracking', status = 'disconnected' }: Props) {
  const bg =
    status === 'connected'
      ? styles.bgConnected
      : status === 'connecting'
        ? styles.bgConnecting
        : styles.bgDisconnected;

  return (
    <View style={[styles.badge, bg]}>
      <Text style={styles.text}>
        {label} · {status[0].toUpperCase() + status.slice(1)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  text: { color: '#fff', fontWeight: '700', fontSize: 12 },
  bgConnected: { backgroundColor: '#468189' },
  bgConnecting: { backgroundColor: '#7BA5AB' },
  bgDisconnected: { backgroundColor: '#ED6C6C' },
});
