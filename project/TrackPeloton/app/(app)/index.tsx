import { useSession } from "@/context/ctx";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

export default function Home() {
  const { signOut } = useSession();
  return (
    <View className="flex-1 items-center justify-center bg-white">
      <Text>Stack Screen!</Text>
      <TouchableOpacity onPress={() => signOut()}>
        <Text>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}
