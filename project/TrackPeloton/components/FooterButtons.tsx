import styles from "@/_utils/css";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

type Props = { onManageTeams: () => void; onSignOut: () => void };

export default function FooterButtons({ onManageTeams, onSignOut }: Props) {
  return (
    <>
      <View style={styles.managerBtnWrap}>
        <TouchableOpacity style={[styles.actionFooterBtn, styles.managerBtn]} onPress={onManageTeams}>
          <Text style={styles.managerBtnText}>Manage Teams</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.bottomContainer}>
        <TouchableOpacity style={[styles.actionFooterBtn, styles.signOutBtn]} onPress={onSignOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </>
  );
}
