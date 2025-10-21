// components/AthleteSelect.tsx
import baseStyles from "@/_utils/css";
import { Athlete } from "@/types/liveTrackingTypes";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import React, { useMemo } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type Props = {
  athletes: Athlete[];
  value: string | null;
  onChange: (id: string) => void;
  open: boolean;
  setOpen: (v: boolean) => void;
  placeholder?: string;
};

export default function AthleteSelect({
  athletes,
  value,
  onChange,
  open,
  setOpen,
  placeholder = "Select athlete",
}: Props) {
  const current = useMemo(
    () => athletes.find((a) => a.id === value) || null,
    [athletes, value]
  );
  const disabled = athletes.length === 0;

  return (
    <>
      {/* Trigger */}
      <TouchableOpacity
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[baseStyles.trigger, disabled && baseStyles.triggerDisabled]}
      >
        <Text style={baseStyles.currentValue} numberOfLines={1}>
          {current?.name ?? placeholder}
        </Text>

        <MaterialCommunityIcons
          name={open ? "chevron-up" : "chevron-down"}
          size={22}
          color="#525252"
        />
      </TouchableOpacity>

      {/* Modal List */}
      <Modal
        transparent
        visible={open}
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={baseStyles.backdrop} onPress={() => setOpen(false)} />
        <View style={baseStyles.sheet}>
          <Text style={baseStyles.sheetTitle}>Select athlete</Text>
          <View style={baseStyles.athleteDivider} />
          {athletes.map((a) => {
            const selected = a.id === value;
            return (
              <TouchableOpacity
                key={a.id}
                onPress={() => {
                  onChange(a.id);
                  setOpen(false);
                }}
                style={[baseStyles.item, selected && baseStyles.itemSelected]}
                accessibilityRole="button"
                accessibilityLabel={`Select ${a.name}`}
              >
                <Text
                  style={[
                    baseStyles.itemText,
                    selected && baseStyles.itemTextSelected,
                  ]}
                >
                  {a.name}
                </Text>
                {selected && (
                  <MaterialCommunityIcons
                    name="check"
                    size={18}
                    color="#468189"
                  />
                )}
              </TouchableOpacity>
            );
          })}
          {athletes.length === 0 && (
            <View style={baseStyles.emptyWrap}>
              <Text style={baseStyles.emptyText}>No athletes available</Text>
            </View>
          )}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    backgroundColor: "#fff",
    borderColor: "#e5e5e5",
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  triggerDisabled: {
    opacity: 0.6,
  },
  triggerLeft: {
    flexDirection: "column",
    flex: 1,
    gap: 2,
  },
  placeholder: {
    fontSize: 12,
    color: "#737373",
  },
  currentValue: {
    fontSize: 14,
    color: "#171717",
    fontWeight: "600",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  sheet: {
    position: "absolute",
    left: 16,
    right: 16,
    top: 120,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 10,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  sheetTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#262626",
    paddingHorizontal: 6,
    paddingTop: 6,
    paddingBottom: 8,
  },
  divider: {
    height: 1,
    backgroundColor: "#f4f4f5",
    marginBottom: 4,
  },
  item: {
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  itemSelected: {
    backgroundColor: "#EEF6F7",
  },
  itemText: {
    fontSize: 15,
    color: "#111827",
  },
  itemTextSelected: {
    color: "#2f5c61",
    fontWeight: "700",
  },
  emptyWrap: {
    paddingHorizontal: 10,
    paddingVertical: 16,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 13,
    color: "#737373",
  },
});
