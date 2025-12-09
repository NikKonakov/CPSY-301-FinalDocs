/**
 * MetricCard component - Displays a single performance metric with label, value, and optional unit
 * 
 * Used in live tracking and performance screens to show fitness metrics like:
 * - Heart Rate (BPM)
 * - Power (Watts)
 * - Speed (km/h)
 * - Cadence (RPM)
 * - Distance, Duration, Calories
 * 
 * @component
 */

import React from 'react';
import { Text, View } from 'react-native';
import { cn } from '@/lib/utils';

/**
 * Props for MetricCard component
 * 
 * @interface Props
 * @property {string} label - The metric name/label displayed above the value
 * @property {string | number | null} [value] - The metric value (shows '--' if null/undefined)
 * @property {string} [unit] - Optional unit displayed below the value (e.g., 'BPM', 'W', 'km/h')
 * @property {boolean} [disabled] - If true, applies disabled styling (grayed out)
 */
type Props = {
  label: string;
  value?: string | number | null;
  unit?: string;
  disabled?: boolean;
};

/**
 * MetricCard - Displays a formatted metric card
 * 
 * @param {Props} props - Component props
 * @returns {JSX.Element} Rendered metric card
 * 
 * @example
 * ```tsx
 * <MetricCard label="Heart Rate" value={145} unit="BPM" />
 * <MetricCard label="Power" value={250} unit="W" />
 * <MetricCard label="Speed" value={null} unit="km/h" disabled />
 * ```
 */
export default function MetricCard({ label, value, unit, disabled }: Props) {
  return (
    <View
      className={cn(
        'mb-3 w-[48%] items-center rounded-2xl bg-white p-4 shadow shadow-black/10',
        disabled && 'bg-neutral-100 opacity-60'
      )}
    >
      <Text className="mb-1 text-[12px] font-medium text-neutral-500">{label}</Text>
      <Text className={cn('mb-0.5 text-2xl font-extrabold', disabled && 'text-neutral-400')}>
        {value ?? '--'}
      </Text>
      {!!unit && <Text className="text-[11px] font-medium text-neutral-400">{unit}</Text>}
    </View>
  );
}
