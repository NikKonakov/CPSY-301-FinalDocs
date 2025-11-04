import React from "react";
import { View, TouchableOpacity, Text } from "react-native";
import styles from "@/_utils/css";

type FilterKey = "TODAY" | "WEEK";
type Props = {
  value: FilterKey;
  onChange: (next: FilterKey) => void;
  count?: number;
  showTitle?: boolean;
  title?: string;
};

export default function SessionFilters({
  value,
  onChange,
  count,
  showTitle = true,
  title = "Upcoming Sessions",
}: Props) {
  return (
    <View style={styles.sectionHeaderRow}>
      {showTitle && (
        <View style={styles.sectionTitleWrap}>
          <Text style={styles.sectionTitle}>{title}</Text>
          {!!count && <Text style={styles.sectionCounter}>{count}</Text>}
        </View>
      )}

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