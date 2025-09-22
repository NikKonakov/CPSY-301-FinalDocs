import React from "react";
import { View, TouchableOpacity, Text } from "react-native";
import styles from "@/_utils/css";

type FilterKey = "TODAY" | "WEEK";
type Props = { value: FilterKey; onChange: (next: FilterKey) => void; count?: number };

export default function SessionFilters({ value, onChange, count }: Props) {
  return (
    <View style={styles.sectionHeaderRow}>
      <View style={styles.sectionTitleWrap}>
        <Text style={styles.sectionTitle}>Upcoming Sessions</Text>
        {!!count && <Text style={styles.sectionCounter}>{count}</Text>}
      </View>

      <View style={styles.filterChipsRow}>
        {(["TODAY", "WEEK"] as const).map((k) => {
          const selected = value === k;
          return (
            <TouchableOpacity
              key={k}
              onPress={() => onChange(k)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                {k === "WEEK" ? "Next 7 Days" : "Today"}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
