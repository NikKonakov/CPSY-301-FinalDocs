import styles from "@/_utils/css";
import { timeConverter } from "@/_utils/timeUtils";
import { FontAwesome6 } from "@expo/vector-icons";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Float } from "react-native/Libraries/Types/CodegenTypes";
import SessionCardEditModal from "./ui/SessionCardEditModal";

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
  const [trackingStatus, setTrackingStatus] = React.useState(props.isTracking);
  return (
    <>
      <View style={trackingStatus ? styles.cardHighlighted : styles.card}>
        <View style={styles.sessionTitleRow}>
          <FontAwesome6 name="diamond" size={24} color="orange" />
          <Text style={styles.sessionTitleText}>{cardTitle}</Text>
        </View>
        {time != null ? (
          <View style={styles.sessionDetailRow}>
            <FontAwesome6 name="clock" size={18} color="blue" />
            <Text style={styles.sessionDetailText}>
              {timeConverter(time, timeFormatAM)}
            </Text>
          </View>
        ) : null}
        <View style={styles.sessionDetailRow}>
          <FontAwesome6 name="location-crosshairs" size={18} color="green" />
          <Text style={styles.sessionDetailText}>{location.locationName}</Text>
        </View>
        <View style={styles.divider} />
        {coachNote != null ? (
          <View>
            <Text style={styles.coachNoteLabel}>Coach’s note</Text>
            <View style={styles.sessionDetailRow}>
              <FontAwesome6 name="pencil" size={18} color="red" />
              <Text style={styles.sessionDetailText}>{coachNote}</Text>
            </View>
          </View>
        ) : null}
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={
              trackingStatus ? styles.primaryButtonActive : styles.primaryButton
            }
            onPress={() => {
              setTrackingStatus(!trackingStatus);
            }}
          >
            <Text
              style={
                trackingStatus
                  ? styles.buttonTextPrimaryActive
                  : styles.buttonTextPrimary
              }
            >
              {trackingStatus ? "Stop Tracking" : "Start Tracking"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => {
              //Open Edit Menu Modal
              setIsModalOpen(true);
              //   console.log(
              //     "Edit button pressed, open modal",
              //     " Status:",
              //     isModalOpen
              //   );
            }}
          >
            <Text style={styles.buttonTextSecondary}>Edit Session</Text>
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
