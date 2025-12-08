/**
 * SessionFilters component - Filter buttons for session lists
 * 
 * Provides filtering controls for training session lists with:
 * - TODAY: Shows only today's sessions
 * - WEEK (Next 7 Days): Shows sessions in the next 7 days
 * 
 * Features:
 * - Theme-aware styling (light/dark mode)
 * - Session count badge
 * - Customizable title
 * - Active filter highlighting
 * 
 * @component
 */

import styles from '@/_utils/css';
import { useTheme } from '@/context/themeContext';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

/**
 * Filter key type - defines available filter options
 * @typedef {'TODAY' | 'WEEK'} FilterKey
 */
type FilterKey = 'TODAY' | 'WEEK';

/**
 * Props for SessionFilters component
 * 
 * @interface Props
 * @property {FilterKey} value - Currently selected filter
 * @property {function} onChange - Callback when filter selection changes
 * @property {number} [count] - Number of sessions (displayed in badge)
 * @property {boolean} [showTitle=true] - Whether to show section title
 * @property {string} [title='Upcoming Sessions'] - Section title text
 * @property {boolean} [isDark] - Force dark/light theme (overrides context theme)
 */
type Props = {
  value: FilterKey;
  onChange: (next: FilterKey) => void;
  count?: number;
  showTitle?: boolean;
  title?: string;
  isDark?: boolean;
};

/**
 * SessionFilters - Renders filter buttons for session lists
 * 
 * @param {Props} props - Component props
 * @returns {JSX.Element} Filter controls with title and count
 * 
 * @example
 * ```tsx
 * const [filter, setFilter] = useState<FilterKey>('TODAY');
 * 
 * <SessionFilters
 *   value={filter}
 *   onChange={setFilter}
 *   count={5}
 *   title="My Sessions"
 * />
 * ```
 */
export default function SessionFilters({
  value,
  onChange,
  count,
  showTitle = true,
  title = 'Upcoming Sessions',
  isDark: propIsDark,
}: Props) {
  const { theme } = useTheme();
  const isDark = propIsDark ?? theme === 'dark';

  return (
    <View style={styles.sectionHeaderRow}>
      {showTitle && (
        <View style={styles.sectionTitleWrap}>
          {/* 🔥 Title */}
          <Text style={[styles.sectionTitle, { color: isDark ? '#f9fafb' : '#111827' }]}>
            {title}
          </Text>

          {/* 🔥 Counter */}
          {!!count && (
            <Text
              style={[
                styles.sectionCounter,
                {
                  color: isDark ? '#ffffff' : '#ffffff',
                  backgroundColor: isDark ? '#468189' : '#468189',
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  borderRadius: 10,
                },
              ]}
            >
              {count}
            </Text>
          )}
        </View>
      )}

      {/* 🔥 Filter Buttons */}
      <View style={styles.filterChipsRow}>
        {(['TODAY', 'WEEK'] as const).map((k) => {
          const selected = value === k;
          return (
            <TouchableOpacity
              key={k}
              onPress={() => onChange(k)}
              style={[
                styles.chip,
                {
                  backgroundColor: selected
                    ? isDark
                      ? '#468189'
                      : '#468189'
                    : isDark
                      ? '#1f2937'
                      : '#ffffff',
                  borderColor: isDark ? '#374151' : '#468189',
                  borderWidth: 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  selected
                    ? {
                        color: isDark ? '#fff' : '#ffffff',
                        fontWeight: '600',
                      }
                    : {
                        color: isDark ? '#fff' : '#468189',
                      },
                ]}
              >
                {k === 'WEEK' ? 'Next 7 Days' : 'Today'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
