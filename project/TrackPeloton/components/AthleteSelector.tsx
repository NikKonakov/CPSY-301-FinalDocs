/**
 * @fileoverview AthleteSelector Component
 * 
 * A reusable component that fetches athletes from Firestore and displays
 * them in a dropdown selector. Handles loading states and athlete selection.
 * 
 * @component
 * @example
 * ```tsx
 * <AthleteSelector
 *   onAthleteSelect={(athleteId) => {
 *     console.log('Selected athlete:', athleteId);
 *   }}
 *   placeholder="Select an athlete"
 * />
 * ```
 */

import AthleteSelect from "@/components/AthleteSelect";
import { getAthletesLite, getDocument } from "@/firebase/firestoreFunctions";
import { Athlete } from "@/types/liveTrackingTypes";
import { AthleteListItem } from "@/types/athleteTypes";
import { Team } from "@/types/teamsTypes";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";

interface AthleteSelectorProps {
  /** Callback function called when an athlete is selected */
  onAthleteSelect?: (athleteId: string | null) => void;
  /** Placeholder text for the dropdown */
  placeholder?: string;
  /** Initial selected athlete ID */
  initialAthleteId?: string | null;
  /** Custom container className */
  containerClassName?: string;
  /** Team ID to filter athletes by. If provided, only shows athletes from this team */
  teamId?: string | null;
}

/**
 * AthleteSelector Component
 * 
 * Fetches athletes from Firestore and displays them in a dropdown.
 * Automatically handles loading states and data fetching.
 * 
 * @param {AthleteSelectorProps} props - Component props
 * @returns {JSX.Element} Athlete selector dropdown component
 */
export default function AthleteSelector({
  onAthleteSelect,
  placeholder = "Select athlete",
  initialAthleteId = null,
  containerClassName = "mb-4",
  teamId = null,
}: AthleteSelectorProps) {
  // State management
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [selectedAthleteId, setSelectedAthleteId] = useState<string | null>(
    initialAthleteId
  );
  const [athleteOpen, setAthleteOpen] = useState(false);
  const [loadingAthletes, setLoadingAthletes] = useState(true);

  /**
   * Fetches athletes from Firestore and filters by team if teamId is provided
   * Converts AthleteListItem[] to Athlete[] format for the dropdown
   */
  useEffect(() => {
    const fetchAthletes = async () => {
      try {
        setLoadingAthletes(true);
        const athleteList: AthleteListItem[] = await getAthletesLite();

        console.log("[AthleteSelector] Fetched athletes:", athleteList.length);
        console.log("[AthleteSelector] Filtering by teamId:", teamId);

        let filteredAthletes = athleteList;

        // Filter by team if teamId is provided
        if (teamId) {
          // Fetch team document to get memberIds
          try {
            const team = await getDocument<Team>(teamId, "teams");
            const teamMemberIds = team?.memberIds || [];

            console.log("[AthleteSelector] Team memberIds:", teamMemberIds.length);

            // Filter athletes by:
            // 1. Athletes whose teamId matches (can be string or array)
            // 2. OR athletes whose id is in the team's memberIds array
            filteredAthletes = athleteList.filter((athlete) => {
              // Check if athlete's teamId matches
              const hasTeamId =
                (Array.isArray(athlete.teamId) && athlete.teamId.includes(teamId)) ||
                athlete.teamId === teamId;

              // Check if athlete is in team's memberIds
              const isTeamMember = teamMemberIds.includes(athlete.id);

              return hasTeamId || isTeamMember;
            });

            console.log(
              "[AthleteSelector] Filtered athletes by team:",
              filteredAthletes.length
            );
          } catch (teamError) {
            console.error(
              "[AthleteSelector] Failed to fetch team document:",
              teamError
            );
            // Fallback: filter only by athlete.teamId
            filteredAthletes = athleteList.filter((athlete) => {
              return (
                (Array.isArray(athlete.teamId) && athlete.teamId.includes(teamId)) ||
                athlete.teamId === teamId
              );
            });
          }
        }

        // Convert AthleteListItem[] to Athlete[] format
        const athletesData: Athlete[] = filteredAthletes.map((athlete) => ({
          id: athlete.id,
          name: athlete.name || athlete.displayName || "Unknown Athlete",
        }));

        console.log("[AthleteSelector] Final athletes count:", athletesData.length);
        setAthletes(athletesData);
      } catch (error) {
        console.error("[AthleteSelector] Failed to fetch athletes:", error);
        setAthletes([]);
      } finally {
        setLoadingAthletes(false);
      }
    };

    fetchAthletes();
  }, [teamId]); // Re-fetch when teamId changes

  /**
   * Handles athlete selection change
   * Updates local state and calls the parent callback
   */
  const handleAthleteChange = (athleteId: string) => {
    setSelectedAthleteId(athleteId);
    onAthleteSelect?.(athleteId);
  };

  // Debug: Log current state
  console.log("[AthleteSelector] Render state:", {
    loadingAthletes,
    athletesCount: athletes.length,
    selectedAthleteId,
    athleteOpen,
    teamId,
  });

  return (
    <View className={containerClassName}>
      {loadingAthletes ? (
        <View className="bg-white rounded-xl p-4 border border-gray-200 items-center">
          <ActivityIndicator size="small" color="#468189" />
          <Text className="text-sm text-gray-600 mt-2">Loading athletes...</Text>
        </View>
      ) : athletes.length === 0 ? (
        <View className="bg-white rounded-xl p-4 border border-gray-200">
          <Text className="text-sm text-gray-600 text-center">
            No athletes available. Please add athletes in the athlete manager.
          </Text>
        </View>
      ) : (
        <>
          <AthleteSelect
            athletes={athletes}
            value={selectedAthleteId}
            onChange={handleAthleteChange}
            open={athleteOpen}
            setOpen={setAthleteOpen}
            placeholder={placeholder}
          />
          {/* Debug info - remove in production */}
          {__DEV__ && (
            <Text className="text-xs text-gray-400 mt-1">
              Debug: {athletes.length} athletes loaded, Modal open: {athleteOpen ? "Yes" : "No"}
            </Text>
          )}
        </>
      )}
    </View>
  );
}

