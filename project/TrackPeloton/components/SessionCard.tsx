import styles from '@/_utils/css';
import { timeConverter } from '@/_utils/timeUtils';
import { useTheme } from '@/context/themeContext';
import { FontAwesome6 } from '@expo/vector-icons';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import SessionCardEditModal from './ui/SessionCardEditModal';

export type SessionCardTime = {
  startTime: Date;
  endTime: Date;
};

export type SessionCardLocation = {
  locationName: string;
  latitude: number;
  longitude: number;
};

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

const SessionCard: React.FC<SessionCardProps> = (props) => {
  console.log('[SessionCard] Rendering:', {
    cardTitle: props.cardTitle,
    hasTime: !!props.time,
    startTime: props.time?.startTime,
    endTime: props.time?.endTime,
    hasLocation: !!props.location,
    teamName: props.teamName,
    eventId: props.meta?.eventId,
  });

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
        <Text
          style={[
            styles.sessionTitleText,
            { color: isDark ? '#f9fafb' : '#111827' },
          ]}
        >
          {cardTitle || 'Untitled Session'}
        </Text>
      </View>

      {/* Team name */}
      {teamName ? (
        <View style={styles.sessionDetailRow}>
          <FontAwesome6 name="users" size={15} color={iconColor} />
          <Text
            style={[
              styles.sessionDetailText,
              { color: isDark ? '#e5e7eb' : '#4b5563' },
            ]}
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
          <Text
            style={[
              styles.sessionDetailText,
              { color: isDark ? '#e5e7eb' : '#4b5563' },
            ]}
          >
            {timeConverter(time)}
          </Text>
        </View>
      ) : null}

      {/* Location */}
      {location?.locationName?.trim() ? (
        <View style={styles.sessionDetailRow}>
          <FontAwesome6 name="location-crosshairs" size={17} color="#4b7b7c" />
          <Text
            style={[
              styles.sessionDetailText,
              { color: isDark ? '#e5e7eb' : '#4b5563' },
            ]}
            numberOfLines={1}
          >
            {location.locationName}
          </Text>
        </View>
      ) : null}

      {/* Divider */}
      {location?.locationName?.trim() && coachNote?.trim() ? (
        <View
          style={[
            styles.divider,
            { backgroundColor: isDark ? '#374151' : '#e5e7eb' },
          ]}
        />
      ) : null}

      {/* Coach note */}
      {coachNote?.trim() ? (
        <View>
          <Text
            style={[
              styles.coachNoteLabel,
              { color: isDark ? '#9ca3af' : '#6b7280' },
            ]}
          >
            Coach’s note
          </Text>
          <View style={styles.sessionDetailRow}>
            <FontAwesome6 name="pencil" size={15} color="#4b7b7c" />
            <Text
              style={[
                styles.sessionDetailText,
                { color: isDark ? '#e5e7eb' : '#4b5563' },
              ]}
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
            <Text
              style={[
                styles.buttonTextPrimary,
                { color: '#ffffff', fontWeight: '600' },
              ]}
            >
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
            <Text
              style={[
                styles.buttonTextSecondary,
                { color: isDark ? '#e5e7eb' : '#468189' },
              ]}
            >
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
