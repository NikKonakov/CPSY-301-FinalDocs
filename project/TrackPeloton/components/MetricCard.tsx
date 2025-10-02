import React from "react";
import { Text, View } from "react-native";
import { cn } from "@/lib/utils";

type Props = {
  label: string;
  value?: string | number | null;
  unit?: string;
  disabled?: boolean;
};
export default function MetricCard({ label, value, unit, disabled }: Props) {
  return (
    <View className={cn(
      "bg-white w-[48%] p-4 mb-3 rounded-2xl items-center shadow shadow-black/10",
      disabled && "opacity-60 bg-neutral-100"
    )}>
      <Text className="text-[12px] text-neutral-500 mb-1 font-medium">{label}</Text>
      <Text className={cn("text-2xl font-extrabold mb-0.5", disabled && "text-neutral-400")}>
        {value ?? "--"}
      </Text>
      {!!unit && <Text className="text-[11px] text-neutral-400 font-medium">{unit}</Text>}
    </View>
  );
}
