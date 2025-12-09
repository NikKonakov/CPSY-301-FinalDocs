/**
 * ControlBar component - Session control buttons for live tracking
 * 
 * Provides control buttons for managing an active tracking session:
 * - Pause/Resume: Toggle session pause state
 * - Refresh: Reload live data/reconnect devices
 * - End Tracking & Save: Complete session and save summary
 * 
 * Supports disabled state when no active session or devices are connected.
 * 
 * @component
 */

import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { cn } from '@/lib/utils';

/**
 * Props for ControlBar component
 * 
 * @interface Props
 * @property {function} onPause - Callback when pause/resume button is pressed
 * @property {function} onRefresh - Callback when refresh button is pressed
 * @property {function} onEnd - Callback when end tracking button is pressed
 * @property {boolean} [paused] - Whether session is currently paused
 * @property {boolean} [disabled] - Whether controls should be disabled
 */
type Props = {
  onPause: () => void;
  onRefresh: () => void;
  onEnd: () => void;
  paused?: boolean;
  disabled?: boolean;
};

/**
 * ControlBar - Renders session control buttons
 * 
 * @param {Props} props - Component props
 * @returns {JSX.Element} Control bar with pause, refresh, and end buttons
 * 
 * @example
 * ```tsx
 * <ControlBar
 *   onPause={() => setIsPaused(!isPaused)}
 *   onRefresh={() => reconnectDevices()}
 *   onEnd={() => saveAndEndSession()}
 *   paused={isPaused}
 *   disabled={!isConnected}
 * />
 * ```
 */
export default function ControlBar({ onPause, onRefresh, onEnd, paused, disabled }: Props) {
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
          <Text className="font-semibold text-neutral-800">{paused ? 'Resume' : 'Pause'}</Text>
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
        <Text className="font-bold text-white">End Tracking & Save Summary</Text>
      </TouchableOpacity>
    </View>
  );
}
