import styles from "@/_utils/css";
import { getCurrentTimeOfDay } from "@/_utils/timeUtils";
import React from "react";
import { Text } from "react-native";

export const SmartMessageDisplayer = ({
  name,
  isDark,
}: {
  name: string | null;
  isDark: boolean;
}) => {
  return (
    <Text
      style={[
        styles.greetingText,
        { color: isDark ? "#ffffff" : "#111827" },
      ]}
    >
      Good {getCurrentTimeOfDay()}, {name ?? "Coach"}!
    </Text>
  );
};