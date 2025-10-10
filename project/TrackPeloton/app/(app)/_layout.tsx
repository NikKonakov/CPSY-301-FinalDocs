import { useSession } from "@/context/ctx";
import { FirebaseAuthUser } from "@/types/auth";
import { router, Stack } from "expo-router";
import Drawer from "expo-router/drawer";
import React from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

const RootDrawerMainLayout = () => {
  return (
    <GestureHandlerRootView>
      <StackLayout />
      {/* <DrawerLayout></DrawerLayout> */}
    </GestureHandlerRootView>
  );
};

export default RootDrawerMainLayout;

const DrawerLayout = () => {
  return (
    <Drawer>
      <Drawer.Screen
        name="index"
        options={{
          drawerLabel: "Home Page",
          title: "Home",
          drawerItemStyle: { display: "none" },
        }}
      />
      <Drawer.Screen
        name="(app-coach)"
        options={{
          drawerLabel: "Coach Side View",
          title: "Coach",
          headerShown: false,
        }}
      />
      <Drawer.Screen
        name="(app-athlete)"
        options={{
          drawerLabel: "Athlete Side View",
          title: "Athlete",
          headerShown: false,
        }}
      />
      <Drawer.Screen
        name="(app-coach)/messenger"
        options={{ drawerItemStyle: { display: "none" } }}
      />
      <Drawer.Screen
        name="(app-coach)/performance"
        options={{ drawerItemStyle: { display: "none" } }}
      />
    </Drawer>
  );
};

const StackLayout = () => {
  const { session } = useSession();
  // Type assertion for userData as FirebaseAuthUser
  const firebaseUser = JSON.parse(session || "{}") as FirebaseAuthUser;
  const userRole = firebaseUser?.role;
  // console.log(`[app/_layout.tsx] Current User: ${JSON.stringify(firebaseUser)}`);
  // console.log(`[app/_layout.tsx] Current User Role: ${userRole}`);
  React.useEffect(() => {
    if (userRole === "athlete") {
      router.replace("./(app-athlete)");
    } else if (userRole === "coach") {
      router.replace("./(app-coach)");
    }
  }, [userRole]);
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="(app-coach)" options={{ headerShown: false }} />
      <Stack.Screen name="(app-athlete)" options={{ headerShown: false }} />
      <Stack.Screen
        name="athlete-manager"
        options={{ title: "Athlete Manager" }}
      />
    </Stack>
  );
};
