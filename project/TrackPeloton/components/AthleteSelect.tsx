/**
 * AthleteSelect component - Dropdown selector for choosing an athlete
 * 
 * A modal-based select component that allows coaches to:
 * - View a list of available athletes
 * - Select a specific athlete from the list
 * - Display the currently selected athlete
 * - Handle empty/disabled states
 * 
 * Features:
 * - Modal overlay for selection
 * - Searchable list of athletes
 * - Visual feedback for current selection
 * - Disabled state when no athletes available
 * 
 * @component
 */

import baseStyles from '@/_utils/css';
import { Athlete } from '@/types/liveTrackingTypes';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React, { useMemo } from 'react';
import { Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';

/**
 * Props for AthleteSelect component
 * 
 * @interface Props
 * @property {Athlete[]} athletes - Array of available athletes to choose from
 * @property {string | null} value - ID of currently selected athlete
 * @property {function} onChange - Callback when athlete selection changes
 * @property {boolean} open - Whether the selection modal is open
 * @property {function} setOpen - Function to control modal open/close state
 * @property {string} [placeholder='Select athlete'] - Placeholder text when no athlete selected
 */
type Props = {
  athletes: Athlete[];
  value: string | null;
  onChange: (id: string) => void;
  open: boolean;
  setOpen: (v: boolean) => void;
  placeholder?: string;
};

/**
 * AthleteSelect - Renders athlete selection dropdown
 * 
 * @param {Props} props - Component props
 * @returns {JSX.Element} Athlete selector with modal
 * 
 * @example
 * ```tsx
 * const [selectedAthlete, setSelectedAthlete] = useState<string | null>(null);
 * const [modalOpen, setModalOpen] = useState(false);
 * 
 * <AthleteSelect
 *   athletes={teamAthletes}
 *   value={selectedAthlete}
 *   onChange={setSelectedAthlete}
 *   open={modalOpen}
 *   setOpen={setModalOpen}
 *   placeholder="Choose an athlete"
 * />
 * ```
 */
export default function AthleteSelect({
  athletes,
  value,
  onChange,
  open,
  setOpen,
  placeholder = 'Select athlete',
}: Props) {
  const current = useMemo(() => athletes.find((a) => a.id === value) || null, [athletes, value]);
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
          name={open ? 'chevron-up' : 'chevron-down'}
          size={22}
          color="#525252"
        />
      </TouchableOpacity>

      {/* Modal List */}
      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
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
                <Text style={[baseStyles.itemText, selected && baseStyles.itemTextSelected]}>
                  {a.name}
                </Text>
                {selected && <MaterialCommunityIcons name="check" size={18} color="#468189" />}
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
