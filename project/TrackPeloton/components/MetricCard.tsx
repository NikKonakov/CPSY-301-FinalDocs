import React from 'react';
import { Text, View } from 'react-native';
import { cn } from '@/lib/utils';

type Props = {
  label: string;
  value?: string | number | null;
  unit?: string;
  disabled?: boolean;
};
export default function MetricCard({ label, value, unit, disabled }: Props) {
  return (
    <View
      className={cn(
        'mb-3 w-[48%] items-center rounded-2xl bg-white p-4 shadow shadow-black/10',
        disabled && 'bg-neutral-100 opacity-60'
      )}
    >
      <Text className="mb-1 text-[12px] font-medium text-neutral-500">
        {label}
      </Text>
      <Text
        className={cn(
          'mb-0.5 text-2xl font-extrabold',
          disabled && 'text-neutral-400'
        )}
      >
        {value ?? '--'}
      </Text>
      {!!unit && (
        <Text className="text-[11px] font-medium text-neutral-400">{unit}</Text>
      )}
    </View>
  );
}
