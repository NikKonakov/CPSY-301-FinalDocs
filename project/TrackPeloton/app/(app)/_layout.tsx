import Drawer from "expo-router/drawer";
import React from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

const RootDrawerMainLayout = () => {
  return (
    <GestureHandlerRootView>
      <DrawerLayout></DrawerLayout>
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
