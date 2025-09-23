import styles from "@/_utils/css";
import { timeConverter } from "@/_utils/timeUtils";
import { FontAwesome6 } from "@expo/vector-icons";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Float } from "react-native/Libraries/Types/CodegenTypes";
import SessionCardEditModal from "./ui/SessionCardEditModal";
import { router } from "expo-router";

export type SessionCardTime = {
  startTime: Date;
  endTime: Date;
};

export type SessionCardLocation = {
  locationName: string;
  latitude: Float;
  longitude: Float;
};

// export type SessionCardPerms = {
//   permissionLevel: 0 | 1 | 2 | 3;
// };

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
  //   permissionLevel: SessionCardPerms;
  permissionLevel: 0 | 1 | 2 | 3;
  isTracking?: boolean;
  meta?: { eventId?: string };
  teamName?: string;
  onStartTracking?: (card: SessionCardProps) => void; 
  onOpenCalendar?: (card: SessionCardProps) => void;
};

const SessionCard = (props: SessionCardProps) => {
  //`as` keyword used to assert that type of props.time corresponds to SessionCardTime
  const [cardTitle, setCardTitle] = React.useState<string>(
    props.cardTitle as string
  );
  const [time, setTime] = React.useState<SessionCardTime>(
    props.time as SessionCardTime
  );
  const [location, setLocation] = React.useState<SessionCardLocation>(
    props.location as SessionCardLocation
  );
  const [coachNote, setCoachNote] = React.useState<string>(
    props.coachNote as string
  );
  const [permissionLevel, setPermissionLevel] = React.useState(
    props.permissionLevel
  );
  const [timeFormatAM, setTimeFormat] = React.useState<boolean>(
    props.timeFormat === 12 ? true : false
  );
  const [isModalOpen, setIsModalOpen] = React.useState<boolean>(false);
  /**
   * Changes the status of the tracking card.
   * If true, the card will be highlighted,
   * else it will be in normal state.
   */

  return (
    <>
      <View style={styles.card}>
        <View style={styles.sessionTitleRow}>
          <Text style={styles.sessionTitleText}>{cardTitle}</Text>
        </View>
        {time != null ? (
          <View style={styles.sessionDetailRow}>
            <FontAwesome6 name="clock" size={15} color="#4b7b7c" />
            <Text style={styles.sessionDetailText}>
              {timeConverter(time, timeFormatAM)}
            </Text>
          </View>
        ) : null}
        <View style={styles.sessionDetailRow}>
          <FontAwesome6 name="location-crosshairs" size={17} color="#4b7b7c" />
          <Text style={styles.sessionDetailText}>{location.locationName}</Text>
        </View>
        <View style={styles.divider} />
        {coachNote != null ? (
          <View>
            <Text style={styles.coachNoteLabel}>Coach’s note</Text>
            <View style={styles.sessionDetailRow}>
              <FontAwesome6 name="pencil" size={15} color="#4b7b7c" />
              <Text style={styles.sessionDetailText}>{coachNote}</Text>
            </View>
          </View>
        ) : null}
        <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => router.push("/live-tracking")}
            >
              <Text style={styles.buttonTextPrimary}>Start Tracking</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => props.onOpenCalendar?.(props)}
            >
              <Text style={styles.buttonTextSecondary}>View in Calendar</Text>
            </TouchableOpacity>

          {isModalOpen ? (
            <>
              <SessionCardEditModal
                isModalOpen={isModalOpen}
                setIsModalOpen={setIsModalOpen}
                time={time}
                setTime={setTime}
                location={location}
                setLocation={setLocation}
                coachNote={coachNote}
                setCoachNote={setCoachNote}
                timeFormatAM={timeFormatAM}
                setTimeFormat={setTimeFormat}
                cardTitle={cardTitle}
                setCardTitle={setCardTitle}
              ></SessionCardEditModal>
            </>
          ) : null}
        </View>
      </View>
    </>
  );
};

export default SessionCard;
