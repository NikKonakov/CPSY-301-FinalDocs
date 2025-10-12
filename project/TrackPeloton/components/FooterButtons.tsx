import styles from "@/_utils/css";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

type Props = { onSignOut: () => void };

export default function FooterButtons({ onSignOut }: Props) {
  return (
    <View style={styles.bottomContainer}>
      <TouchableOpacity
        style={[styles.actionFooterBtn, styles.signOutBtn]}
        onPress={onSignOut}
      >
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}
