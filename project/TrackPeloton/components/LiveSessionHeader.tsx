import React from 'react';
import { Text, View } from 'react-native';
import StatusBadge from './StatusBadge';

type Props = {
  sessionTitle: string;
  trackingStatus: 'connected' | 'connecting' | 'disconnected';
};

export default function LiveSessionHeader({
  sessionTitle,
  trackingStatus,
}: Props) {
  return (
    <View className="mb-3">
      <View className="flex-row items-center justify-between">
        <Text className="text-xl font-extrabold text-neutral-800">
          Current Session
        </Text>
        <StatusBadge status={trackingStatus} />
      </View>
      <Text className="mt-1 text-[12px] text-neutral-500">{sessionTitle}</Text>
    </View>
  );
}
