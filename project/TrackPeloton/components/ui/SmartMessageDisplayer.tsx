import styles from "@/_utils/css";
import { getCurrentTimeOfDay } from "@/_utils/timeUtils";
import React from "react";
import { Text } from "react-native";

export const SmartMessageDisplayer = ({ name }: { name: string | null }) => {
  return (
    <Text style={styles.greetingText}>
      Good {getCurrentTimeOfDay()}, {name ?? "Coach"}!
    </Text>
  );
};
