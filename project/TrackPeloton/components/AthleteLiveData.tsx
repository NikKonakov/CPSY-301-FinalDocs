/**
 * @fileoverview AthleteLiveData Component
 * 
 * Fetches and displays liveData from Firebase for a selected athlete.
 * Polls every 2 seconds to read data (read-only).
 * Matches athleteId with the liveData document ID.
 * 
 * Only fetches data when an athlete is selected from the dropdown.
 */

import { formatTimeDuration } from "@/_utils/bleDataParsers";
import { getDocument } from "@/firebase/firestoreFunctions";
import { doc, onSnapshot } from "@react-native-firebase/firestore";
import { DB } from "@/firebase/firestoreFunctions";
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";

interface LiveDataMetrics {
  heartRate: number;
  cadence: number;
  power: number;
  speed: number;
  timeDuration: number;
  distance: number;
}

interface AthleteLiveDataProps {
  /** Athlete ID to fetch liveData for (document ID in liveData collection) */
  athleteId: string | null;
  /** Callback function called when data is updated */
  onDataUpdate?: (data: LiveDataMetrics | null) => void;
  /** Show loading indicator */
  showLoading?: boolean;
  /** Custom container className */
  containerClassName?: string;
  /** Show empty state message */
  showEmptyState?: boolean;
  /** Pause data fetching when true */
  paused?: boolean;
}

/**
 * AthleteLiveData Component
 * 
 * Fetches liveData from Firebase every 2 seconds for the selected athlete.
 * The document ID in the liveData collection should match the athleteId.
 * Only reads data (no writes) - read-only operation.
 * 
 * @param {AthleteLiveDataProps} props - Component props
 * @returns {JSX.Element} Live data display component
 */
export default function AthleteLiveData({
  athleteId,
  onDataUpdate,
  showLoading = true,
  containerClassName = "mb-4",
  showEmptyState = true,
  paused = false,
}: AthleteLiveDataProps) {
  const [liveData, setLiveData] = useState<LiveDataMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasData, setHasData] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Ref to store unsubscribe function for cleanup
  const unsubscribeRef = useRef<(() => void) | null>(null);

  /**
   * Sets up real-time listener for liveData from Firebase
   * Uses Firestore onSnapshot for real-time updates (more efficient than polling)
   */
  useEffect(() => {
    if (!athleteId) {
      // Reset data when no athlete is selected
      setLiveData(null);
      setHasData(false);
      setLoading(false);
      setError(null);
      onDataUpdate?.(null);
      
      // Unsubscribe from any existing listener
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
      return;
    }

    // If paused, don't start listener
    if (paused) {
      console.log(`[AthleteLiveData] ⏸️ Listener paused - not starting`);
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
      return;
    }

    console.log(`[AthleteLiveData] Setting up real-time listener for athlete: ${athleteId}`);
    setLoading(true);
    setError(null);

    try {
      // Set up real-time listener using Firestore onSnapshot
      const docRef = doc(DB, "liveData", athleteId);
      
      const unsubscribe = onSnapshot(
        docRef,
        (snapshot) => {
          if (!snapshot.exists()) {
            console.log(`[AthleteLiveData] No liveData document found for athlete ${athleteId}`);
            setHasData(false);
            setLoading(false);
            setLiveData(null);
            setError(null);
            onDataUpdate?.(null);
            return;
          }

          const data = snapshot.data();

          // Map Firebase data to component state
          // Firebase uses capitalized field names: HR, Cadence, Power, Speed, Distance, Duration
          const mappedData: LiveDataMetrics = {
            heartRate: data?.HR || 0,
            cadence: data?.Cadence || 0,
            power: data?.Power || 0,
            speed: data?.Speed || 0,
            timeDuration: data?.Duration || 0,
            distance: data?.Distance || 0,
          };

          console.log(`[AthleteLiveData] ✅ Real-time data received:`, mappedData);

          // Update state
          setLiveData(mappedData);
          setHasData(true);
          setLoading(false);
          setError(null);
          
          // Call callback to update parent component
          onDataUpdate?.(mappedData);
        },
        (err) => {
          console.error("[AthleteLiveData] ❌ Error in real-time listener:", err);
          setError(err.message || "Failed to fetch live data");
          setHasData(false);
          setLoading(false);
          onDataUpdate?.(null);
        }
      );

      // Store unsubscribe function
      unsubscribeRef.current = unsubscribe;

      console.log(`[AthleteLiveData] ✅ Real-time listener started - will update instantly when data changes`);
    } catch (err: any) {
      console.error("[AthleteLiveData] ❌ Error setting up listener:", err);
      setError(err.message || "Failed to set up live data listener");
      setLoading(false);
      setHasData(false);
      onDataUpdate?.(null);
    }

    // Cleanup: Unsubscribe when component unmounts or athlete changes
    return () => {
      console.log(`[AthleteLiveData] Cleaning up listener for athlete: ${athleteId}`);
      
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [athleteId, onDataUpdate, paused]);

  // Loading state
  if (loading && showLoading) {
    return (
      <View className={containerClassName}>
        <View className="bg-white rounded-xl p-4 border border-gray-200 items-center">
          <ActivityIndicator size="small" color="#468189" />
          <Text className="text-sm text-gray-600 mt-2">Loading live data...</Text>
        </View>
      </View>
    );
  }

  // Error state
  if (error) {
    return (
      <View className={containerClassName}>
        <View className="bg-red-50 rounded-xl p-4 border border-red-200">
          <Text className="text-sm text-red-600 text-center">
            Error: {error}
          </Text>
        </View>
      </View>
    );
  }

  // Empty state (no athlete selected)
  if (!athleteId) {
    if (showEmptyState) {
      return (
        <View className={containerClassName}>
          <View className="bg-gray-50 rounded-xl p-4 border border-gray-200">
            <Text className="text-sm text-gray-600 text-center">
              Select an athlete to view live data
            </Text>
          </View>
        </View>
      );
    }
    return null;
  }
  return null;
}

export type { LiveDataMetrics, AthleteLiveDataProps };
