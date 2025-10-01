import styles from "@/_utils/css";
import { SmartMessageDisplayer } from "@/components/ui/SmartMessageDisplayer";
import React from "react";
import { Text, View } from "react-native";
import { UserMenu } from "./user-menu";

type Props = {
  name: string | null;
  photo?: string | null;
  greeting: string;
};

export default function GreetingRow({ name, photo, greeting }: Props) {
  return (
    <View style={styles.greetingRow}>
      <View style={styles.greetingLeft}>
        <SmartMessageDisplayer name={name ?? ""} />
        <Text style={styles.headerText}>{greeting}</Text>
      </View>
      {photo && <UserMenu />}
    </View>
  );
}
