import styles from '@/_utils/css';
import { getCurrentTimeOfDay } from '@/_utils/timeUtils';
import React from 'react';
import { Text } from 'react-native';

export const SmartMessageDisplayer = ({
  name,
  isDark,
}: {
  name: string | null;
  isDark: boolean;
}) => {
  const timeOfDay = getCurrentTimeOfDay();
  const displayName = name ?? 'Coach';

  console.log('[SmartMessageDisplayer] Rendering:', {
    name,
    timeOfDay,
    displayName,
    isDark,
  });

  return (
    <Text
      style={[styles.greetingText, { color: isDark ? '#ffffff' : '#111827' }]}
    >
      {`Good ${timeOfDay}, ${displayName}!`}
    </Text>
  );
};
