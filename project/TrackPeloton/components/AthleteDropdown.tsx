import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { AthleteListItem } from "@/types/athleteTypes";
import React from "react";
import { Text, View } from "react-native";

type Props = {
  athletes: AthleteListItem[];
  selectedAthlete: string | null;
  onSelectAthlete: (athleteId: string | null) => void;
  loading?: boolean;
};

export default function AthleteDropdown({
  athletes,
  selectedAthlete,
  onSelectAthlete,
  loading = false,
}: Props) {
  const selectedAthleteData = athletes.find(a => a.id === selectedAthlete);

  const athleteOptions = athletes.map((athlete) => ({
    value: athlete.id,
    label: athlete.name || athlete.displayName || athlete.email,
  }));

  const selectedOption = selectedAthlete ? athleteOptions.find(opt => opt.value === selectedAthlete) : undefined;

  return (
    <View className="flex-1">
      <Text className="text-sm font-medium text-gray-700 mb-2">Athlete</Text>
      <Select
        value={selectedOption}
        onValueChange={(option) => onSelectAthlete(option?.value || null)}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder={loading ? "Loading..." : "Select athlete"}>
            {selectedOption?.label}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {athleteOptions.map((option) => (
            <SelectItem key={option.value} value={option.value} label={option.label}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </View>
  );
}