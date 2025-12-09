/**
 * SessionListItem component - Simple list item for displaying session information
 * 
 * Displays training session details in a compact list format:
 * - Session title
 * - Start and end date/time
 * - Location (if provided)
 * 
 * Used in lists and search results where a lightweight session display is needed.
 * For more feature-rich display, use SessionCard component instead.
 * 
 * @component
 * @see SessionCard for full-featured session display
 */

import type { SessionItem } from '@/types/dbTypes';
import { Text, View } from 'react-native';

/**
 * SessionListItem - Renders a compact session info card
 * 
 * @param {Object} props - Component props
 * @param {SessionItem} props.s - Session data object
 * @returns {JSX.Element} Compact session list item
 * 
 * @example
 * ```tsx
 * const session = {
 *   id: 'session-123',
 *   title: 'Morning Run',
 *   startAt: new Date('2025-01-15T07:00:00'),
 *   endAt: new Date('2025-01-15T08:00:00'),
 *   location: 'Central Park',
 *   teamId: 'team-456'
 * };
 * 
 * <SessionListItem s={session} />
 * ```
 */
export default function SessionListItem({ s }: { s: SessionItem }) {
  return (
    <View
      style={{
        padding: 12,
        backgroundColor: 'white',
        borderRadius: 10,
        marginVertical: 6,
      }}
    >
      <Text style={{ fontWeight: '700' }}>{s.title}</Text>
      <Text style={{ marginTop: 2 }}>
        {s.startAt.toLocaleDateString()} {s.startAt.toLocaleTimeString()} —{' '}
        {s.endAt.toLocaleTimeString()}
      </Text>
      {!!s.location && <Text style={{ marginTop: 2 }}>{s.location}</Text>}
    </View>
  );
}
