import styles from "@/_utils/css";
import { getCurrentTimeOfDayAMString } from "@/_utils/timeUtils";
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
};

export type SessionCardProps = {
  cardTitle: string;
  time: SessionCardTime;
  location: SessionCardLocation;
  coachNote: string;
  timeFormat?: 12 | 24;
  permissionLevel: 1 | 2 | 3; //1 = view and track only, 2 = perms level 1 + edit, 3 = view, edit, delete
  isTracking?: boolean;
};

// To be moved in utils
const timeConverter = (time: SessionCardTime, amPmFormat: boolean = true) => {
  if (time.startTime > time.endTime) {
    throw new Error("Time Function: startTime must be before endTime");
  }
  if (time.startTime != null && time.endTime != null) {
    return stringTimeBuilder(time, amPmFormat);
  } else {
    throw new Error("Time Function: startTime and endTime must be defined");
  }
};

const timeDifferenceInMinutes = (timeStart: Date, timeEnd: Date) => {
  /**
   * Getting time in milliseconds.
   * After that, comparing two intances of Date objects.
   * Dividing the result by 1000 to get seconds,
   * and by 60 to get minutes.
   * @returns minutes difference between two Date objects.
   */
  return (timeEnd.getTime() - timeStart.getTime()) / (1000 * 60);
};

const stringTimeBuilder = (
  time: SessionCardTime,
  amPmFormat: boolean = true
) => {
  let startHours = time.startTime.getHours();
  let startMinutes = time.startTime.getMinutes();
  let endHours = time.endTime.getHours();
  let endMinutes = time.endTime.getMinutes();

  if (amPmFormat) {
    return (
      /**
       * Description of ternary return statement for me in the future:
       * 1) It calls function and checks if time is morning or afternoon, after it build string accordingly, including edge case with 12 PM.
       * 2) It checks if minutes are less than 10, if its the case it adds 0 before.
       * 3) Does the same as case 1, but for end time hours.
       * 4) Does the same as case 2, but for end time minutes.
       */
      `${getCurrentTimeOfDayAMString(time.startTime) === "AM" ? startHours : startHours === 12 ? startHours : startHours - 12}:${startMinutes < 10 ? "0" + startMinutes : startMinutes} ${getCurrentTimeOfDayAMString(time.startTime)} - ${getCurrentTimeOfDayAMString(time.endTime) === "AM" ? endHours : endHours === 12 ? endHours : endHours - 12}:${endMinutes < 10 ? "0" + endMinutes : endMinutes} ${getCurrentTimeOfDayAMString(time.startTime)} (${timeDifferenceInMinutes(time.startTime, time.endTime)} mins)`
    );
  } else {
    return (
      /**
       * Description of ternary return statement for me in the future:
       * 1) It just displays starting hour.
       * 2) It checks if minutes are less than 10, if its the case it adds 0 before, otherwise does not apply any changes.
       * 3) It just displays ending hour.
       * 4) Does the same as case 2, but for end time minutes.
       */
      `${startHours}:${startMinutes < 10 ? "0" + startMinutes : startMinutes} - ${endHours}:${endMinutes < 10 ? "0" + endMinutes : endHours} (${timeDifferenceInMinutes(time.startTime, time.endTime)} mins)`
    );
  }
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
  const [permissionLevel, setPermissionLevel] = React.useState<number>(
    props.permissionLevel as 1 | 2 | 3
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
