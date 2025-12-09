/**
 * @file useLiveDataSync Hook
 * @description Syncs live sensor data to Firebase every second with error handling
 * 
 * Features:
 * - Writes to Firebase every 1 second when active
 * - Automatic retry with exponential backoff on failures
 * - Rate limit detection and handling
 * - Graceful error handling
 * - Automatic cleanup when session ends
 * - Supports 20+ concurrent users
 * 
 * Firebase Structure:
 * - Collection: 'liveData'
 * - Document ID: athleteId
 * - Fields: HR, Cadence, Power, Speed, Distance, Duration (capitalized)
 */

import { updateDocument, setDocument } from '@/firebase/firestoreFunctions';
import { Timestamp } from '@react-native-firebase/firestore';
import * as Sentry from '@sentry/react-native';
import { useCallback, useEffect, useRef } from 'react';

interface LiveDataMetrics {
  heartRate: number;
  cadence: number;
  power: number;
  speed: number;
  timeDuration: number;
  distance: number;
}

interface UseLiveDataSyncOptions {
  /** Athlete ID (user ID) - required for syncing */
  athleteId: string | null;
  /** Live data to sync */
  liveData: LiveDataMetrics;
  /** Whether the session is active */
  isActive: boolean;
  /** Whether syncing is paused */
  paused?: boolean;
  /** Update interval in milliseconds (default: 1000ms = 1 second) */
  updateInterval?: number;
  /** Enable debug logging */
  debug?: boolean;
}

/**
 * Custom hook to sync live sensor data to Firebase every second
 * 
 * @param options - Configuration options for syncing
 * @returns Sync state
 * 
 * @example
 * ```tsx
 * const { isSyncing, error } = useLiveDataSync({
 *   athleteId: userData?.id,
 *   liveData: { heartRate: 150, cadence: 90, power: 200, speed: 25, timeDuration: 120, distance: 0.5 },
 *   isActive: isSessionActive && connectedDevices.length > 0,
 *   paused: false,
 * });
 * ```
 */
export const useLiveDataSync = (options: UseLiveDataSyncOptions) => {
  const {
    athleteId,
    liveData,
    isActive,
    paused = false,
    updateInterval = 1000, // 1 second as requested
    debug = false,
  } = options;

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isMountedRef = useRef(true);
  const retryCountRef = useRef(0);
  const lastErrorRef = useRef<string | null>(null);
  const liveDataRef = useRef<LiveDataMetrics>(liveData);

  /**
   * Converts camelCase liveData to Firebase capitalized format
   */
  const formatForFirebase = useCallback((data: LiveDataMetrics) => {
    return {
      HR: data.heartRate,
      Cadence: data.cadence,
      Power: data.power,
      Speed: data.speed,
      Distance: data.distance,
      Duration: data.timeDuration,
    };
  }, []);

  /**
   * Writes live data to Firebase with retry logic
   */
  const syncToFirebase = useCallback(
    async (data: LiveDataMetrics): Promise<boolean> => {
      if (!athleteId) {
        if (debug) console.log('[useLiveDataSync] No athleteId, skipping sync');
        return false;
      }

      if (!isMountedRef.current) {
        if (debug) console.log('[useLiveDataSync] Component unmounted, skipping sync');
        return false;
      }

      try {
        const firebaseData = formatForFirebase(data);

        // Use setDocument with merge: true to create or update
        // This avoids the "not-found" error when document doesn't exist yet
        await setDocument(
          {
            id: athleteId,
            ...firebaseData,
            updatedAt: Timestamp.now(),
          },
          'liveData',
          false, // isTest
          { merge: true } // Merge option - creates if doesn't exist, updates if exists
        );

        if (debug) {
          console.log(`[useLiveDataSync] ✅ Synced liveData for ${athleteId} at ${new Date().toISOString()}:`, firebaseData);
        }

        // Reset retry count on success
        retryCountRef.current = 0;
        lastErrorRef.current = null;
        return true;
      } catch (error: any) {
        const errorMessage = error?.message || 'Failed to sync live data';
        const errorCode = error?.code;

        // Check for rate limiting
        const isRateLimit =
          errorCode === 'resource-exhausted' ||
          errorCode === 'deadline-exceeded' ||
          errorMessage?.toLowerCase().includes('quota') ||
          errorMessage?.toLowerCase().includes('rate limit');

        if (debug) {
          console.error(`[useLiveDataSync] ❌ Sync error:`, error);
        }

        // Log to Sentry (but throttle to avoid spam)
        if (retryCountRef.current === 0 || retryCountRef.current % 10 === 0) {
          Sentry.captureException(error, {
            tags: {
              feature: 'live_data_sync',
              action: 'sync_to_firebase',
              isRateLimit: isRateLimit.toString(),
            },
            extra: {
              athleteId,
              errorCode,
              retryCount: retryCountRef.current,
            },
          });
        }

        // Retry with exponential backoff (max 3 retries)
        if (retryCountRef.current < 3) {
          const retryDelay = Math.min(500 * Math.pow(2, retryCountRef.current), 2000); // Max 2s

          retryCountRef.current += 1;
          lastErrorRef.current = isRateLimit
            ? 'Rate limited - retrying...'
            : errorMessage;

          if (debug) {
            console.log(
              `[useLiveDataSync] Retrying in ${retryDelay}ms (attempt ${retryCountRef.current}/3)`
            );
          }

          retryTimeoutRef.current = setTimeout(() => {
            syncToFirebase(data);
          }, retryDelay);

          return false;
        }

        // Max retries reached
        lastErrorRef.current = isRateLimit
          ? 'Rate limited - will retry on next interval'
          : `Sync failed: ${errorMessage}`;

        return false;
      }
    },
    [athleteId, formatForFirebase, debug]
  );

  /**
   * Clears live data document when session ends
   */
  const clearLiveData = useCallback(async () => {
    if (!athleteId) return;

    try {
      const clearData = {
        HR: 0,
        Cadence: 0,
        Power: 0,
        Speed: 0,
        Distance: 0,
        Duration: 0,
      };

      // Try to update existing document first
      try {
        await updateDocument(
          {
            id: athleteId,
            ...clearData,
          },
          'liveData'
        );

        if (debug) {
          console.log(`[useLiveDataSync] ✅ Cleared liveData for ${athleteId}`);
        }
      } catch (updateError: any) {
        // If document doesn't exist, create it with zeros (or just ignore)
        // This is fine - if document doesn't exist, there's nothing to clear
        if (updateError?.code === 'not-found' || updateError?.message?.includes('not found')) {
          if (debug) {
            console.log(`[useLiveDataSync] No liveData document to clear for ${athleteId}`);
          }
          // Optionally create document with zeros, or just return
          // For now, we'll just return since there's nothing to clear
          return;
        }
        // Re-throw if it's a different error
        throw updateError;
      }
    } catch (error) {
      // Only log non-not-found errors
      const errorMessage = error?.message || '';
      if (!errorMessage.includes('not found') && !errorMessage.includes('not-found')) {
        console.error('[useLiveDataSync] Error clearing liveData:', error);
        Sentry.captureException(error, {
          tags: { feature: 'live_data_sync', action: 'clear_live_data' },
        });
      }
    }
  }, [athleteId, debug]);

  // Keep liveDataRef updated with latest data
  useEffect(() => {
    liveDataRef.current = liveData;
  }, [liveData]);

  // Auto-start/stop based on isActive and paused
  useEffect(() => {
    if (isActive && !paused && athleteId) {
      // Initial sync
      syncToFirebase(liveDataRef.current);

      // Set up interval to sync every second with latest data
      intervalRef.current = setInterval(() => {
        if (isMountedRef.current && !paused) {
          // Use ref to get latest liveData value
          syncToFirebase(liveDataRef.current);
        }
      }, updateInterval);

      if (debug) {
        console.log(`[useLiveDataSync] ✅ Started sync with ${updateInterval}ms interval for athlete ${athleteId}`);
      }
    } else {
      // Stop syncing
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        if (debug) {
          console.log(`[useLiveDataSync] ⏸ Stopped sync`);
        }
      }

      // Clear data when session ends
      if (!isActive && athleteId) {
        clearLiveData();
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
        retryTimeoutRef.current = null;
      }
    };
  }, [isActive, paused, athleteId, updateInterval, syncToFirebase, clearLiveData, debug]);

  // Cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
        retryTimeoutRef.current = null;
      }
    };
  }, []);

  return {
    isSyncing: intervalRef.current !== null,
    error: lastErrorRef.current,
  };
};

export type { UseLiveDataSyncOptions, LiveDataMetrics };
