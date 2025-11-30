import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Props = {
  label?: string;
  status?: 'connected' | 'connecting' | 'disconnected';
};

export default function StatusBadge({
  label = 'Live Tracking',
  status = 'disconnected',
}: Props) {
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
