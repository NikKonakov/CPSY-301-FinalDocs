import { SmartMessageDisplayer } from "@/components/ui/SmartMessageDisplayer";
import React from "react";
import { Text, View } from "react-native";
import { UserMenu } from "./user-menu-TP-APP";

type Props = {
  name: string | null;
  photo?: string | null;
  greeting: string;
};

export default function GreetingRow({ name, greeting }: Props) {
  return (
    <View className="flex-row items-center justify-between ">
      <View className="flex-1">
        <SmartMessageDisplayer name={name ?? ""} />
        <Text className="text-lg font-medium mr-4">{greeting}</Text>
      </View>
      <UserMenu />
    </View>
  );
}
