/**
 * @fileoverview AthleteLiveData Component
 *
 * Fetches and displays liveData from Firebase for a selected athlete.
 * Polls every 2 seconds to read data (read-only).
 * Matches athleteId with the liveData document ID.
 *
 * Only fetches data when an athlete is selected from the dropdown.
 */

import { formatTimeDuration } from '@/_utils/bleDataParsers';
import { getDocument } from '@/firebase/firestoreFunctions';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';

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
  containerClassName = 'mb-4',
  showEmptyState = true,
  paused = false,
}: AthleteLiveDataProps) {
  const [liveData, setLiveData] = useState<LiveDataMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasData, setHasData] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ref to store interval ID for cleanup
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Fetches liveData from Firebase for the selected athlete
   * Reads data from liveData collection where document ID = athleteId
   */
  const fetchLiveData = React.useCallback(async () => {
    // Stop if paused
    if (paused) {
      console.log(`[AthleteLiveData] ⏸️ Fetching paused - skipping fetch`);
      return;
    }

    if (!athleteId) {
      return;
    }

    try {
      console.log(
        `[AthleteLiveData] Fetching liveData for athlete: ${athleteId}`
      );

      // Read data from Firebase (read-only)
      const data = await getDocument<any>(athleteId, 'liveData');

      if (data) {
        // Map Firebase data to component state
        // Firebase uses capitalized field names: HR, Cadence, Power, Speed, Distance, Duration
        const mappedData: LiveDataMetrics = {
          heartRate: data.HR || 0,
          cadence: data.Cadence || 0,
          power: data.Power || 0,
          speed: data.Speed || 0,
          timeDuration: data.Duration || 0,
          distance: data.Distance || 0,
        };

        console.log(`[AthleteLiveData] Data received:`, mappedData);

        // Update state
        setLiveData(mappedData);
        setHasData(true);
        setLoading(false);
        setError(null);

        // Call callback to update parent component
        onDataUpdate?.(mappedData);
      } else {
        console.log(
          `[AthleteLiveData] No liveData found for athlete ${athleteId}`
        );
        setHasData(false);
        setLoading(false);
        setLiveData(null);
        setError(null);
        onDataUpdate?.(null);
      }
    } catch (err: any) {
      console.error('[AthleteLiveData] Error fetching liveData:', err);
      setError(err.message || 'Failed to fetch live data');
      setHasData(false);
      setLoading(false);
      onDataUpdate?.(null);
    }
  }, [athleteId, onDataUpdate, paused]);

  /**
   * Sets up polling every 2 seconds when athlete is selected
   * Only reads data (no writes)
   */
  useEffect(() => {
    if (!athleteId) {
      // Reset data when no athlete is selected
      setLiveData(null);
      setHasData(false);
      setLoading(false);
      setError(null);
      onDataUpdate?.(null);

      // Clear any existing interval
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // If paused, don't start polling
    if (paused) {
      console.log(
        `[AthleteLiveData] ⏸️ Polling paused - not starting interval`
      );
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    console.log(
      `[AthleteLiveData] Setting up 2-second polling for athlete: ${athleteId}`
    );
    setLoading(true);
    setError(null);

    // Fetch immediately on mount (don't wait for first interval)
    fetchLiveData();

    // Set up interval to fetch every 2 seconds (2000 milliseconds)
    intervalRef.current = setInterval(() => {
      // Check if paused before fetching
      if (paused) {
        console.log(
          `[AthleteLiveData] ⏸️ Interval triggered but paused - skipping fetch`
        );
        return;
      }
      console.log(
        `[AthleteLiveData] 2-second interval triggered, fetching data...`
      );
      fetchLiveData();
    }, 2000); // Exactly 2 seconds

    console.log(
      `[AthleteLiveData] Polling started - will update every 2 seconds`
    );

    // Cleanup: Clear interval when component unmounts or athlete changes
    return () => {
      console.log(
        `[AthleteLiveData] Cleaning up polling for athlete: ${athleteId}`
      );

      // Clear interval
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [athleteId, fetchLiveData, paused]);

  // Loading state
  if (loading && showLoading) {
    return (
      <View className={containerClassName}>
        <View className="items-center rounded-xl border border-gray-200 bg-white p-4">
          <ActivityIndicator size="small" color="#468189" />
          <Text className="mt-2 text-sm text-gray-600">
            Loading live data...
          </Text>
        </View>
      </View>
    );
  }

  // Error state
  if (error) {
    return (
      <View className={containerClassName}>
        <View className="rounded-xl border border-red-200 bg-red-50 p-4">
          <Text className="text-center text-sm text-red-600">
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
          <View className="rounded-xl border border-gray-200 bg-gray-50 p-4">
            <Text className="text-center text-sm text-gray-600">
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
