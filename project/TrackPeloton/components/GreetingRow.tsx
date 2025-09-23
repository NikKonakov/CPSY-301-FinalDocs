import React from "react";
import { View, Text } from "react-native";
import { Image } from "expo-image";
import styles from "@/_utils/css";
import { SmartMessageDisplayer } from "@/components/ui/SmartMessageDisplayer";

type Props = { name: string | null; photo?: string | null; greeting: string };

export default function GreetingRow({ name, photo, greeting }: Props) {
  return (
    <View style={styles.greetingRow}>
      <View style={styles.greetingLeft}>
        <SmartMessageDisplayer name={name ?? ""} />
        <Text style={styles.headerText}>{greeting}</Text>
      </View>
      {photo && (
        <Image source={{ uri: photo }} style={[styles.userImage, styles.userImageFixed]} />
      )}
    </View>
  );
}
