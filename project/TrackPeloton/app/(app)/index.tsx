import styles from "@/_utils/css";
import { getCurrentTimeOfDay } from "@/_utils/timeUtils";
import { useSession } from "@/context/ctx";
import { User } from "@react-native-google-signin/google-signin";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

//TODO: Add scrollable view component to this screen

let SmartMessageDisplayer = ({ name }: { name: string | null }) => {
  return (
    <Text style={styles.greetingText}>
      Good {getCurrentTimeOfDay()}, {name ?? "Coach"}!
    </Text>
  );
};

export default function HomeScreen() {
  let signOutFunc = useSession().signOut;
  let mockUser: User = {
    user: {
      id: "",
      name: null,
      email: "",
      photo: null,
      givenName: null,
      familyName: null,
    },
    scopes: [],
    idToken: null,
    serverAuthCode: null,
  };

  const [userData, setUserData] = useState<User>(mockUser);
  const jsonString = useSession().session;

  useEffect(() => {
    if (jsonString != null) {
      try {
        setUserData(JSON.parse(jsonString));
      } catch (e) {
        console.error("RN_USE-EFFECT_ERROR: ", e);
      }
    }
  }, [jsonString]);

  //Static Components for Demo

  return (
    <View style={styles.topContainer}>
      {/* Greeting Row */}
      <View style={styles.greetingRow}>
        <View>
          <SmartMessageDisplayer name={userData.user.name} />
          <Text style={styles.headerText}>Today’s Session</Text>
        </View>
        {userData.user.photo && (
          <Image
            source={{ uri: userData.user.photo }}
            style={styles.userImage}
          />
        )}
      </View>
      {/* First Session Card */}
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
      {/* Second Session Card */}
      <View style={styles.card}>
        <View style={styles.sessionTitleRow}>
          <Text style={styles.sessionTitleText}>Endurance Base Ride</Text>
        </View>
        <View style={styles.sessionDetailRow}>
          <Text style={styles.sessionDetailText}>
            11:00 AM - 2:00 PM (180 mins)
          </Text>
        </View>
        <View style={styles.sessionDetailRow}>
          <Text style={styles.sessionDetailText}>Science Park River Loop</Text>
        </View>
        <View style={styles.divider} />
        <Text style={styles.coachNoteLabel}>Coach’s note</Text>
        <Text style={styles.coachNote}>
          Ride steady in Zone 2 (60 - 75 FTP). No sprinting.
        </Text>
        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.secondaryButton}>
            <Text style={styles.buttonTextSecondary}>Edit Session</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => {
            signOutFunc();
          }}
        >
          <Text style={styles.buttonTextSecondary}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
