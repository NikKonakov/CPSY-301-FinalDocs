/**
 * @fileoverview DataSaving Component - Reusable component for saving session data
 * 
 * Provides utilities and a button component for:
 * - Calculating average metrics from data points
 * - Saving session data to Firebase
 * 
 * @example
 * ```tsx
 * import DataSaving, { 
 *   calculateAverages, 
 *   saveSessionData, 
 *   saveDataWithAverages 
 * } from '@/components/DataSaving';
 * 
 * // As a button component
 * <DataSaving
 *   athleteId={athleteId}
 *   sessionId={sessionId}
 *   dataPoints={allDataPoints}
 *   fallbackData={currentData}
 *   onSaveSuccess={(id) => console.log('Saved:', id)}
 *   onSaveError={(error) => console.error('Error:', error)}
 * />
 * 
 * // Or use the complete save function directly (recommended)
 * await saveDataWithAverages({
 *   athleteId,
 *   sessionId,
 *   dataPoints: allDataPoints,
 *   fallbackData: currentData,
 *   onSaveSuccess: (id) => console.log('Saved:', id),
 *   onSaveError: (error) => console.error('Error:', error)
 * });
 * 
 * // Or use the utility functions directly
 * const averages = calculateAverages(allDataPoints);
 * const snapshotId = await saveSessionData({
 *   athleteId,
 *   sessionId,
 *   metrics: averages,
 *   dataPointCount: allDataPoints.length
 * });
 * ```
 */

import { addDocument } from "@/firebase/firestoreFunctions";
import { type LiveDataMetrics } from "@/components/AthleteLiveData";
import { Text, TouchableOpacity } from "react-native";
import { useCallback, useState } from "react";

/**
 * Checks if metrics contain at least one non-zero value
 * 
 * @param metrics - LiveDataMetrics object to check
 * @returns True if at least one metric is greater than zero
 */
function hasNonZeroMetrics(metrics: LiveDataMetrics): boolean {
  return (
    metrics.timeDuration > 0 || 
    metrics.distance > 0 || 
    metrics.heartRate > 0 || 
    metrics.power > 0 ||
    metrics.cadence > 0 ||
    metrics.speed > 0
  );
}

/**
 * Creates a standardized error message for no data scenarios
 * 
 * @param reason - The specific reason for the error ("all zeros" or "no data")
 * @returns Error object with detailed message
 */
function createNoDataError(reason: string): Error {
  const context = reason === "all zeros" 
    ? "The current data shows all zeros." 
    : "No data available.";
  
  return new Error(
    `No data to save. ${context} Please ensure:\n` +
    "1. An athlete is selected\n" +
    "2. Data fetching is active (not paused)\n" +
    "3. Live data exists in Firebase for this athlete\n" +
    "4. Wait for data to be received before saving"
  );
}

/**
 * Calculates average metrics from an array of data points
 * 
 * For rate-based metrics (heartRate, cadence, power, speed), calculates the arithmetic mean.
 * For cumulative metrics (timeDuration, distance), uses the maximum value.
 * 
 * @param dataPoints - Array of LiveDataMetrics to calculate averages from
 * @returns Calculated average metrics, or null if array is empty
 * @example
 * ```ts
 * const points = [
 *   { heartRate: 120, cadence: 80, power: 200, speed: 25, timeDuration: 100, distance: 1.5 },
 *   { heartRate: 130, cadence: 85, power: 220, speed: 27, timeDuration: 200, distance: 3.0 }
 * ];
 * const avg = calculateAverages(points);
 * // Returns: { heartRate: 125, cadence: 83, power: 210, speed: 26, timeDuration: 200, distance: 3.0 }
 * ```
 */
export function calculateAverages(
  dataPoints: LiveDataMetrics[]
): LiveDataMetrics | null {
  if (dataPoints.length === 0) {
    return null;
  }

  const totals = dataPoints.reduce(
    (acc, point) => ({
      heartRate: acc.heartRate + point.heartRate,
      cadence: acc.cadence + point.cadence,
      power: acc.power + point.power,
      speed: acc.speed + point.speed,
      timeDuration: Math.max(acc.timeDuration, point.timeDuration), // Use max duration
      distance: Math.max(acc.distance, point.distance), // Use max distance
    }),
    {
      heartRate: 0,
      cadence: 0,
      power: 0,
      speed: 0,
      timeDuration: 0,
      distance: 0,
    }
  );

  const count = dataPoints.length;
  return {
    heartRate: Math.round(totals.heartRate / count),
    cadence: Math.round(totals.cadence / count),
    power: Math.round(totals.power / count),
    speed: Number((totals.speed / count).toFixed(1)),
    timeDuration: totals.timeDuration,
    distance: Number(totals.distance.toFixed(2)),
  };
}

/**
 * Options for saving session data
 */
export interface SaveSessionDataOptions {
  /** Athlete ID */
  athleteId: string;
  /** Session ID (optional) */
  sessionId?: string | null;
  /** Metrics to save */
  metrics: LiveDataMetrics;
  /** Number of data points used (optional) */
  dataPointCount?: number;
  /** Whether this is average data (optional) */
  isAverage?: boolean;
}

/**
 * Saves session data to Firebase
 * 
 * @param options - Save options including athleteId, sessionId, and metrics
 * @returns Promise resolving to the document ID of the saved snapshot
 * @throws Error if saving fails
 */
export async function saveSessionData(
  options: SaveSessionDataOptions
): Promise<string> {
  const { athleteId, sessionId, metrics, dataPointCount, isAverage = true } = options;

  if (!athleteId) {
    throw new Error("Cannot save: No athlete ID provided");
  }

  console.log("[DataSaving] 💾 Saving session data to Firebase...");
  console.log("[DataSaving] Metrics:", metrics);

  // Create a snapshot document with metrics
  // Note: addDocument will automatically add createdAt/updatedAt timestamps
  const snapshotData: Record<string, unknown> = {
    id: "", // Will be auto-generated by addDocument
    athleteId,
    sessionId: sessionId || null,
    metrics: {
      heartRate: metrics.heartRate,
      cadence: metrics.cadence,
      power: metrics.power,
      speed: metrics.speed,
      distance: metrics.distance,
      timeDuration: metrics.timeDuration,
    },
  };

  // Add optional metadata
  if (dataPointCount !== undefined) {
    snapshotData.dataPointCount = dataPointCount;
  }
  if (isAverage !== undefined) {
    snapshotData.isAverage = isAverage;
  }

  // Save to "sessionSnapshots" collection
  // addDocument will automatically add createdAt/updatedAt as Timestamps
  const snapshotId = await addDocument(snapshotData, "sessionSnapshots");
  console.log(`[DataSaving] ✅ Data saved successfully with ID: ${snapshotId}`);
  
  if (dataPointCount) {
    console.log(`[DataSaving] Saved averages from ${dataPointCount} data points`);
  }

  return snapshotId;
}

/**
 * Options for saving data with automatic average calculation
 */
export interface SaveDataWithAveragesOptions {
  /** Athlete ID */
  athleteId: string | null;
  /** Session ID (optional) */
  sessionId?: string | null;
  /** Array of data points to calculate averages from */
  dataPoints: LiveDataMetrics[];
  /** Fallback data to use if no data points are collected (optional) */
  fallbackData?: LiveDataMetrics | null;
  /** Callback when save is successful */
  onSaveSuccess?: (snapshotId: string) => void;
  /** Callback when save fails */
  onSaveError?: (error: Error) => void;
}

/**
 * Saves data with automatic average calculation from data points
 * 
 * This function handles the complete save logic:
 * - Calculates averages from data points if available
 * - Falls back to fallbackData if no data points
 * - Validates that meaningful data exists
 * - Saves to Firebase with proper metadata
 * 
 * @param options - Save options including athleteId, dataPoints, and fallbackData
 * @returns Promise resolving to the document ID of the saved snapshot, or null if save was skipped
 * @throws Error if saving fails
 */
export async function saveDataWithAverages(
  options: SaveDataWithAveragesOptions
): Promise<string | null> {
  const { athleteId, sessionId, dataPoints, fallbackData, onSaveSuccess, onSaveError } = options;

  if (!athleteId) {
    const error = new Error("No athlete selected");
    console.log("[DataSaving] Cannot save:", error.message);
    onSaveError?.(error);
    return null;
  }

  // Debug logging
  console.log("[DataSaving] Save attempt - Data points:", dataPoints.length);
  console.log("[DataSaving] Save attempt - Fallback data:", fallbackData);

  // Calculate averages from all fetched data points
  const averageMetrics = calculateAverages(dataPoints);

  // Determine which metrics to save
  let metricsToSave: LiveDataMetrics | null = null;
  let dataPointCount: number | undefined = undefined;
  let isAverage = true;

  if (averageMetrics && dataPoints.length > 0) {
    // Use calculated averages if we have data points
    metricsToSave = averageMetrics;
    dataPointCount = dataPoints.length;
    isAverage = true;
    console.log(
      `[DataSaving] Using calculated averages from ${dataPoints.length} data points:`,
      averageMetrics
    );
  } else if (fallbackData) {
    // Use fallback data if available (even if values are zero - zero might be valid)
    // Check if there's at least some meaningful data
    const hasMeaningfulData = hasNonZeroMetrics(fallbackData);
    
    if (hasMeaningfulData) {
      metricsToSave = fallbackData;
      dataPointCount = undefined;
      isAverage = false;
      console.log("[DataSaving] No data points collected, using fallback current data:", fallbackData);
    } else {
      // Fallback data exists but all values are zero/empty
      const error = createNoDataError("all zeros");
      console.log("[DataSaving] Cannot save:", error.message);
      onSaveError?.(error);
      return null;
    }
  } else {
    // No data available at all
    const error = createNoDataError("no data");
    console.log("[DataSaving] Cannot save:", error.message);
    onSaveError?.(error);
    return null;
  }

  try {
    const snapshotId = await saveSessionData({
      athleteId,
      sessionId,
      metrics: metricsToSave,
      dataPointCount,
      isAverage,
    });

    onSaveSuccess?.(snapshotId);
    return snapshotId;
  } catch (error: unknown) {
    console.error("[DataSaving] ❌ Error saving data:", error);
    const saveError = error instanceof Error ? error : new Error(String(error));
    onSaveError?.(saveError);
    throw saveError;
  }
}

/**
 * Style object for TouchableOpacity component
 */
export type ButtonStyle = {
  backgroundColor?: string;
  opacity?: number;
  [key: string]: unknown;
};

/**
 * Props for the DataSaving button component
 */
export interface DataSavingProps {
  /** Athlete ID - required to save session data */
  athleteId: string | null;
  /** Session ID (optional) - associates snapshot with a session */
  sessionId?: string | null;
  /** Array of data points to calculate averages from */
  dataPoints: LiveDataMetrics[];
  /** Fallback data to use if no data points are collected (optional) */
  fallbackData?: LiveDataMetrics | null;
  /** Callback when save is successful - receives the snapshot ID */
  onSaveSuccess?: (snapshotId: string) => void;
  /** Callback when save fails - receives the error object */
  onSaveError?: (error: Error) => void;
  /** Custom button text - defaults to "💾 Save Session" */
  buttonText?: string;
  /** Custom button style object for TouchableOpacity */
  buttonStyle?: ButtonStyle;
  /** Custom button className for styling */
  buttonClassName?: string;
  /** Custom text className for styling */
  textClassName?: string;
  /** Disable the button - prevents clicks when true */
  disabled?: boolean;
}

/**
 * DataSaving Button Component
 * 
 * A reusable button component that calculates averages from data points
 * and saves them to Firebase when pressed.
 * 
 * The component handles:
 * - Loading state display ("Saving...")
 * - Automatic disabling during save operation
 * - Error handling via callback
 * - Success notification via callback
 * 
 * @param props - DataSavingProps configuration object
 * @returns TouchableOpacity button with save functionality
 * 
 * @example
 * ```tsx
 * <DataSaving
 *   athleteId="athlete123"
 *   sessionId="session456"
 *   dataPoints={allDataPoints}
 *   fallbackData={currentData}
 *   onSaveSuccess={(id) => alert(`Saved: ${id}`)}
 *   onSaveError={(err) => alert(err.message)}
 * />
 * ```
 */
export default function DataSaving({
  athleteId,
  sessionId,
  dataPoints,
  fallbackData,
  onSaveSuccess,
  onSaveError,
  buttonText = "💾 Save Session",
  buttonStyle,
  buttonClassName = "flex-1 px-4 py-3 rounded-xl items-center",
  textClassName = "text-gray-900 font-bold text-base",
  disabled = false,
}: DataSavingProps) {
  const [isSaving, setIsSaving] = useState<boolean>(false);

  /**
   * Handles the save button press
   * 
   * Manages loading state and delegates to saveDataWithAverages.
   * Ensures loading state is reset even if save fails.
   * 
   * @async
   * @returns Promise that resolves when save completes or fails
   */
  const handleSave = useCallback(async (): Promise<void> => {
    try {
      setIsSaving(true);
      await saveDataWithAverages({
        athleteId,
        sessionId,
        dataPoints,
        fallbackData,
        onSaveSuccess,
        onSaveError,
      });
    } finally {
      setIsSaving(false);
    }
  }, [athleteId, sessionId, dataPoints, fallbackData, onSaveSuccess, onSaveError]);

  return (
    <TouchableOpacity
      onPress={handleSave}
      activeOpacity={0.8}
      disabled={disabled || isSaving}
      style={[
        {
          backgroundColor: "#FFF9D0",
          opacity: disabled || isSaving ? 0.6 : 1,
        },
        buttonStyle,
      ]}
      className={buttonClassName}
    >
      <Text className={textClassName}>
        {isSaving ? "⏳ Saving..." : buttonText}
      </Text>
    </TouchableOpacity>
  );
}

