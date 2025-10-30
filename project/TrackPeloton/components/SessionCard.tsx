import styles from "@/_utils/css";
import { timeConverter } from "@/_utils/timeUtils";
import { FontAwesome6 } from "@expo/vector-icons";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import SessionCardEditModal from "./ui/SessionCardEditModal";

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

  const iconColor = teamColor;

  const formatTime = (val: Date) =>
    val.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

  return (
    <View style={styles.card}>
      {/* Title */}
      <View style={styles.sessionTitleRow}>
        <Text style={styles.sessionTitleText}>{cardTitle}</Text>
      </View>

      {/* Team name */}
      {teamName ? (
        <View style={styles.sessionDetailRow}>
          <FontAwesome6 name="users" size={15} color={iconColor} />
          <Text style={styles.sessionDetailText} numberOfLines={1}>
            {teamName}
          </Text>
        </View>
      ) : null}

      {/* Time */}
      {time ? (
        <View style={styles.sessionDetailRow}>
          <FontAwesome6 name="clock" size={15} color="#4b7b7c" />
          <Text style={styles.sessionDetailText}>
            {timeConverter(time, timeFormat === 12)}
          </Text>
        </View>
      ) : null}

      {/* Location */}
      {location?.locationName?.trim() ? (
        <View style={styles.sessionDetailRow}>
          <FontAwesome6 name="location-crosshairs" size={17} color="#4b7b7c" />
          <Text style={styles.sessionDetailText} numberOfLines={1}>
            {location.locationName}
          </Text>
        </View>
      ) : null}

      {/* Divider */}
      {location?.locationName?.trim() && coachNote?.trim() ? (
        <View style={styles.divider} />
      ) : null}

      {/* Coach note */}
      {coachNote?.trim() ? (
        <View>
          <Text style={styles.coachNoteLabel}>Coach’s note</Text>
          <View style={styles.sessionDetailRow}>
            <FontAwesome6 name="pencil" size={15} color="#4b7b7c" />
            <Text
              style={styles.sessionDetailText}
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
          style={styles.primaryButton}
          onPress={() => onStartTracking?.(props)}
        >
          <Text style={styles.buttonTextPrimary}>Start Tracking</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => onOpenCalendar?.(props)}
        >
          <Text style={styles.buttonTextSecondary}>View in Calendar</Text>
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
