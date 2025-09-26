import styles from "@/_utils/css";
import { getRandomGreeting } from "@/_utils/randomGreeting";
import { SessionCardProps } from "@/components/SessionCard";
import { SessionCardMapperByDate } from "@/components/SessionCardMapper";
import { SmartMessageDisplayer } from "@/components/ui/SmartMessageDisplayer";
import { useSession } from "@/context/ctx";
import { sessionCards } from "@/mock/constants";
import { User } from "@react-native-google-signin/google-signin";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

//TODO: Add scrollable view component to this screen

export default function CoachHomeScreen() {
  useEffect(() => {}, []);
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
  const [greeting] = useState<string>(getRandomGreeting());
  const jsonString = useSession().session;
  const [sessionCardsData] = useState<SessionCardProps[]>(sessionCards);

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
          <Text style={styles.headerText}>{greeting}</Text>
        </View>
        {userData.user.photo && (
          //ts-ignore
          <TouchableOpacity onPress={() => router.push("..")}>
            <Image
              source={{ uri: userData.user.photo }}
              style={styles.userImage}
            />
          </TouchableOpacity>
        )}
      </View>
      {/* Cards Row */}
      <SessionCardMapperByDate
        childrenProps={{
          sessionCards: sessionCardsData, // your array of SessionCardProps
          title: "Upcoming Sessions",
        }}
      />
      {/* Sign Out Button */}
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
