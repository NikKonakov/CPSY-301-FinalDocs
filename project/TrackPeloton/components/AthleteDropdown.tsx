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
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 8 }}>Athlete</Text>
      <Select
        value={selectedOption}
        onValueChange={(option: any) => onSelectAthlete(option?.value || null)}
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