import { Text, View, StyleSheet, TouchableOpacity } from "react-native";
import React, { Component, use } from "react";
import { Appearance, useColorScheme } from "react-native";
import { TextInput } from "react-native-gesture-handler";
import "../global.css"; // Import tailwind
export default function LoginPage() {
  return (
    <View className="flex-1 justify-center items-center">
      <View className=" border-2 border-black p-4 m-4 rounded-lg bg-gray-200">
        <Text className=" color-slate-400 text-lg">Login With Google</Text>
        <TouchableOpacity className="">Sign In</TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  main: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  textLg: {
    fontSize: 20,
  },
  loginBox: {
    borderWidth: 1,
    borderColor: "black",
    padding: 10,
    margin: 10,
    borderRadius: 5,
    backgroundColor: "lightgray",
  },
  buttonSignIn: {},
  textLgDarkMode: {
    color: "white",
    fontSize: 20,
  },
});
