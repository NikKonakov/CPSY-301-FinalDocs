/**
 * SessionCard component - Displays training session details in a card format
 * 
 * A comprehensive card component for showing training session information including:
 * - Session title and timing
 * - Location details
 * - Coach notes
 * - Team association with color coding
 * - Action buttons (track, edit, calendar)
 * - Permission-based feature access
 * 
 * Supports both 12-hour and 24-hour time formats and integrates with the theme system.
 * 
 * @component
 */

import styles from '@/_utils/css';
import { timeConverter } from '@/_utils/timeUtils';
import { useTheme } from '@/context/themeContext';
import { FontAwesome6 } from '@expo/vector-icons';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import SessionCardEditModal from './ui/SessionCardEditModal';

/**
 * Time information for a session
 * @interface SessionCardTime
 * @property {Date} startTime - Session start date/time
 * @property {Date} endTime - Session end date/time
 */
export type SessionCardTime = {
  startTime: Date;
  endTime: Date;
};

/**
 * Location information for a session
 * @interface SessionCardLocation
 * @property {string} locationName - Human-readable location name
 * @property {number} latitude - Latitude coordinate
 * @property {number} longitude - Longitude coordinate
 */
export type SessionCardLocation = {
  locationName: string;
  latitude: number;
  longitude: number;
};

/**
 * Props for SessionCard component
 * 
 * @interface SessionCardProps
 * @property {string} cardTitle - Session title/name
 * @property {SessionCardTime} time - Start and end time of the session
 * @property {SessionCardLocation} location - Location details
 * @property {string} coachNote - Notes from the coach about the session
 * @property {12 | 24} [timeFormat=24] - Time display format
 * @property {0 | 1 | 2 | 3} [permissionLevel] - User's permission level (0=view, 1=view+track, 2=view+track+edit, 3=full access)
 * @property {boolean} [isTracking] - Whether session is currently being tracked
 * @property {Object} [meta] - Additional metadata including eventId
 * @property {string} [teamName] - Associated team name
 * @property {string} [teamColor] - Team color for visual identification
 * @property {function} [onStartTracking] - Callback when user starts tracking
 * @property {function} [onOpenCalendar] - Callback when user opens calendar
 * @property {boolean} [showActions=true] - Whether to show action buttons
 */
export type SessionCardProps = {
  cardTitle: string;
  time: SessionCardTime;
  location: SessionCardLocation;
  coachNote: string;
  timeFormat?: 12 | 24;
  /**
   * Permission levels:
   * 0 - No access (view only)
   * 1 - View and track only
   * 2 - View, track, and edit
   * 3 - Full access (view, track, edit, delete)
   */
  permissionLevel?: 0 | 1 | 2 | 3;
  isTracking?: boolean;
  meta?: { eventId?: string };
  teamName?: string;
  teamColor?: string;
  onStartTracking?: (card: SessionCardProps) => void;
  onOpenCalendar?: (card: SessionCardProps) => void;
  showActions?: boolean;
};

/**
 * SessionCard - Renders a training session card with details and actions
 * 
 * @param {SessionCardProps} props - Component props
 * @returns {JSX.Element} Rendered session card
 * 
 * @example
 * ```tsx
 * <SessionCard
 *   cardTitle="Morning Interval Training"
 *   time={{ startTime: new Date(), endTime: new Date() }}
 *   location={{ locationName: "Downtown Track", latitude: 51.5, longitude: -0.1 }}
 *   coachNote="Focus on speed intervals"
 *   teamName="Elite Squad"
 *   teamColor="#4b7b7c"
 *   permissionLevel={2}
 *   onStartTracking={(card) => console.log('Start tracking', card)}
 * />
 * ```
 */
const SessionCard: React.FC<SessionCardProps> = (props) => {
  const {
    cardTitle,
    time,
    location,
    coachNote,
    timeFormat = 24,
    teamName,
    teamColor,
    onStartTracking,
    onOpenCalendar,
    showActions = true,
  } = props;

  const [isModalOpen, setIsModalOpen] = React.useState(false);

  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const iconColor = teamColor ?? '#468189';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#111827' : '#ffffff',
          borderColor: isDark ? '#4b5563' : '#e5e7eb',
        },
      ]}
    >
      {/* Title */}
      <View style={styles.sessionTitleRow}>
        <Text style={[styles.sessionTitleText, { color: isDark ? '#f9fafb' : '#111827' }]}>
          {cardTitle || 'Untitled Session'}
        </Text>
      </View>

      {/* Team name */}
      {teamName ? (
        <View style={styles.sessionDetailRow}>
          <FontAwesome6 name="users" size={15} color={iconColor} />
          <Text
            style={[styles.sessionDetailText, { color: isDark ? '#e5e7eb' : '#4b5563' }]}
            numberOfLines={1}
          >
            {teamName}
          </Text>
        </View>
      ) : null}

      {/* Time */}
      {time?.startTime && time?.endTime ? (
        <View style={styles.sessionDetailRow}>
          <FontAwesome6 name="clock" size={15} color="#4b7b7c" />
          <Text style={[styles.sessionDetailText, { color: isDark ? '#e5e7eb' : '#4b5563' }]}>
            {timeConverter(time)}
          </Text>
        </View>
      ) : null}

      {/* Location */}
      {location?.locationName?.trim() ? (
        <View style={styles.sessionDetailRow}>
          <FontAwesome6 name="location-crosshairs" size={17} color="#4b7b7c" />
          <Text
            style={[styles.sessionDetailText, { color: isDark ? '#e5e7eb' : '#4b5563' }]}
            numberOfLines={1}
          >
            {location.locationName}
          </Text>
        </View>
      ) : null}

      {/* Divider */}
      {location?.locationName?.trim() && coachNote?.trim() ? (
        <View style={[styles.divider, { backgroundColor: isDark ? '#374151' : '#e5e7eb' }]} />
      ) : null}

      {/* Coach note */}
      {coachNote?.trim() ? (
        <View>
          <Text style={[styles.coachNoteLabel, { color: isDark ? '#9ca3af' : '#6b7280' }]}>
            Coach’s note
          </Text>
          <View style={styles.sessionDetailRow}>
            <FontAwesome6 name="pencil" size={15} color="#4b7b7c" />
            <Text
              style={[styles.sessionDetailText, { color: isDark ? '#e5e7eb' : '#4b5563' }]}
              numberOfLines={3}
              ellipsizeMode="tail"
            >
              {coachNote}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Actions */}
      {showActions ? (
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[
              styles.primaryButton,
              {
                backgroundColor: '#468189',
              },
            ]}
            onPress={() => onStartTracking?.(props)}
          >
            <Text style={[styles.buttonTextPrimary, { color: '#ffffff', fontWeight: '600' }]}>
              Start Tracking
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.secondaryButton,
              {
                backgroundColor: isDark ? '#1f2937' : '#FFF9D0',
                borderColor: isDark ? '#4b5563' : '#FFF9D0',
                borderWidth: 1,
              },
            ]}
            onPress={() => onOpenCalendar?.(props)}
          >
            <Text style={[styles.buttonTextSecondary, { color: isDark ? '#e5e7eb' : '#468189' }]}>
              View in Calendar
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Edit modal */}
      {isModalOpen ? (
        <SessionCardEditModal
          isModalOpen={isModalOpen}
          setIsModalOpen={setIsModalOpen}
          time={time}
          setTime={() => {}}
          location={location}
          setLocation={() => {}}
          coachNote={coachNote}
          setCoachNote={() => {}}
          timeFormatAM={timeFormat === 12}
          setTimeFormat={() => {}}
          cardTitle={cardTitle}
          setCardTitle={() => {}}
        />
      ) : null}
    </View>
  );
};

export default SessionCard;
