import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { cn } from '@/lib/utils';

type Props = {
  onPause: () => void;
  onRefresh: () => void;
  onEnd: () => void;
  paused?: boolean;
  disabled?: boolean;
};

export default function ControlBar({
  onPause,
  onRefresh,
  onEnd,
  paused,
  disabled,
}: Props) {
  return (
    <View className="mt-4">
      <View className="flex-row justify-between">
        <TouchableOpacity
          disabled={disabled}
          onPress={onPause}
          className={cn(
            'mr-2 flex-1 items-center rounded-2xl px-4 py-3',
            disabled ? 'bg-neutral-300' : 'bg-amber-200'
          )}
        >
          <Text className="font-semibold text-neutral-800">
            {paused ? 'Resume' : 'Pause'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          disabled={disabled}
          onPress={onRefresh}
          className={cn(
            'ml-2 flex-1 items-center rounded-2xl px-4 py-3',
            disabled ? 'bg-neutral-300' : 'bg-emerald-100'
          )}
        >
          <Text className="font-semibold text-neutral-800">Refresh</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        disabled={disabled}
        onPress={onEnd}
        className={cn(
          'mt-3 items-center rounded-2xl px-4 py-3',
          disabled ? 'bg-neutral-300' : 'bg-neutral-800'
        )}
      >
        <Text className="font-bold text-white">
          End Tracking & Save Summary
        </Text>
      </TouchableOpacity>
    </View>
  );
}
