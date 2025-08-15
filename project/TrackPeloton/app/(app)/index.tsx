import { StyleSheet, Text, View } from "react-native";
import cssStyles from "@/_utils/css"
import { useSession } from "@/context/ctx";
import { User } from "@react-native-google-signin/google-signin";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { getCurrentTimeOfDay } from "@/_utils/timeUtils";

let SmartMessageDisplayer = ({ user }: User) => {
  return (
    <>
      <Text>Good {getCurrentTimeOfDay() + ", " + user.name}</Text>
    </>
  );
};

export default function HomeScreen() {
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
  let jsonString = useSession().session;

  useEffect(() => {
    if (jsonString != null) {
      try {
        setUserData(JSON.parse(jsonString));
      } catch (e) {
        console.error("RN_USE-EFFECT_ERROR: ", e);
      }
    }
  }, [jsonString]);
  return (
    <>
      <View style={cssStyles.topContainer}>
        <Image
          source={{
            uri: userData.user.photo,
          }}
          style={cssStyles.userImage}
        />
        <SmartMessageDisplayer user={userData.user} styles={cssStyles.greetingRow} />
      </View>
      <View>

      </View>
      <View>
        
      </View>
    </>
  );
}


