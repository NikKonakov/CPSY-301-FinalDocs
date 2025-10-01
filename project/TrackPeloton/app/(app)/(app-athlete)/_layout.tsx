import { Tabs } from "expo-router";
import React, { useState } from "react";
import { Platform } from "react-native";

import { HapticTab } from "@/components/HapticTab";
import TabBarBackground from "@/components/ui/TabBarBackground";
import { useSession } from "@/context/ctx";
import { useColorScheme } from "@/hooks/useColorScheme";
import { FirebaseAuthUser } from "@/types/auth";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { GestureHandlerRootView } from "react-native-gesture-handler";
export default function TabbedAthleteView() {
  return (
    <GestureHandlerRootView>
      <AtheleteTabLayout></AtheleteTabLayout>
    </GestureHandlerRootView>
  );
}

function AtheleteTabLayout() {
  const { session } = useSession();
  const [firebaseUser] = useState<FirebaseAuthUser>(
    JSON.parse(session as string) as FirebaseAuthUser
  );

  const colorScheme = useColorScheme();
  const activeColor = colorScheme === "dark" ? "#fdf5c3" : "#4b7b7c";
  const inActiveColor = colorScheme === "dark" ? "#ffffff7a" : "#0000007c";

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: inActiveColor,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarBackground: TabBarBackground,
        tabBarStyle: Platform.select({
          ios: {
            // Use a transparent background on iOS to show the blur effect
            position: "absolute",
          },
          default: {},
        }),
      }}
    >
      <Tabs.Screen
        name="(home)"
        options={{
          title: "Home",
          tabBarIcon: ({ focused }) => (
            <FontAwesome
              size={28}
              name="home"
              color={focused ? activeColor : inActiveColor}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="calendar" //The name of the screen has to match the file name of the page
        options={{
          title: "Calendar",
          tabBarIcon: ({ color }) => (
            <FontAwesome size={28} name="calendar" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="performance"
        options={{
          title: "Performance",
          tabBarIcon: ({ color }) => (
            <FontAwesome size={28} name="line-chart" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="messenger"
        options={{
          title: "Messenger",
          tabBarIcon: ({ color }) => (
            <FontAwesome size={28} name="comments-o" color={color} />
          ),
        }}
      />
      {firebaseUser.role === "athlete" && (
        <Tabs.Screen
          name="signUpAsCoach"
          options={{
            title: "Sign Up",
            tabBarIcon: ({ color }) => (
              <FontAwesome size={28} name="user-plus" color={color} />
            ),
          }}
        />
      )}
      <Tabs.Screen name="chat/[chatId]" options={{ href: null }} />
    </Tabs>
  );
}
