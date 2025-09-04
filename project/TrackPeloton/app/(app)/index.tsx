import styles from "@/_utils/css";
import { getCurrentTimeOfDay } from "@/_utils/timeUtils";
import SessionCard from "@/components/SessionCard";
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
      <SessionCard
        cardTitle="Morning Ride"
        time={{
          startTime: new Date("2024-06-01T07:00:00"),
          endTime: new Date("2024-06-01T08:00:00"),
        }}
        location={{
          locationName: "City Park Loop",
        }}
        coachNote="Focus on maintaining a steady pace in Zone 3 (75 - 85 FTP)."
        timeFormat={12}
        permissionLevel={1}
      />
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
