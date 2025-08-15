import styles from "@/_utils/css";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

/**
 * Example of time:
 * 1200 - 12PM
 * 1330 - 1:30PM
 */

export type TimeIntervalType = {
  timeStart: Date;
  timeEnd: Date;
};

export type TimeCookedIntervalType = {
  timeStart: Date;
  timeEnd: Date;
  interval: number;
};

const SessionCard = (
  timeInterval: TimeCookedIntervalType,
  location: string,
  cNote: string
) => {
  return (
    <>
      <View style={styles.card}>
        <View style={styles.sessionTitleRow}>
          <Text style={styles.sessionTitleText}>Hill Climb Interval</Text>
        </View>
        <View style={styles.sessionDetailRow}>
          <Text style={styles.sessionDetailText}>
            7:30 AM - 9:00 AM (90 mins)
          </Text>
        </View>
        <View style={styles.sessionDetailRow}>
          <Text style={styles.sessionDetailText}>Tai Mo Shan East Climb</Text>
        </View>
        <View style={styles.divider} />
        <Text style={styles.coachNoteLabel}>Coach’s note</Text>
        <Text style={styles.coachNote}>
          Focus on holding 90–95% FTP during uphill intervals.
        </Text>
        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.primaryButton}>
            <Text style={styles.buttonTextPrimary}>Start Tracking</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton}>
            <Text style={styles.buttonTextSecondary}>Edit Session</Text>
          </TouchableOpacity>
        </View>
      </View>
    </>
  );
};

export default SessionCard;
