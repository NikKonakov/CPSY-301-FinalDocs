import { formatFullDate } from "@/_utils/dateHelpers";
import { MyPerformanceCardProps } from "@/types/sessionTypes";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { Text, View } from "react-native";
import { useTheme } from "@/context/themeContext";

/**
 * Format a duration from milliseconds to a human-readable string
 * @param date - Date object representing duration in milliseconds
 * @returns Formatted string like "1h 24m" or "45m 30s"
 */
const formatDuration = (date: Date | null | undefined): string => {
  if (!date) return "--";

  const ms = date.getTime();
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  } else if (minutes > 0) {
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    return `${seconds}s`;
  }
};

/**
 * Format a time to a human-readable string (using 12-hour format)
 * @param date - Date object
 * @returns Formatted time string like "08:05 AM"
 */
const formatTime = (date: Date | null | undefined): string => {
  if (!date) return "--";

  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

/**
 * Props for the MyPerformanceCard component.
 *
 * @remarks
 * This interface defines the structure for performance metrics and coach feedback
 * displayed in the MyPerformanceCard component. All performance metrics are optional
 * and can be null if data is unavailable.
 *
 * @property avgPower - Average power output during the activity
 * @property distance - Total distance covered during the activity
 * @property elapsedTime - Total elapsed time for the activity (including pauses)
 * @property pausedTime - Total time the activity was paused
 * @property startTime - Start time of the activity
 * @property endTime - End time of the activity
 * @property avgHeartRate - Average heart rate during the activity
 * @property avgSpeed - Average speed maintained during the activity
 * @property avgCadence - Average cadence (pedaling rate) during the activity
 * @property coachFeedback - Feedback or comments from the coach regarding performance
 * @property powerUnit - Unit of measurement for power (default: typically "watts")
 * @property distanceUnit - Unit of measurement for distance (default: typically "km" or "mi")
 * @property speedUnit - Unit of measurement for speed (default: typically "km/h" or "mph")
 * @property heartRateUnit - Unit of measurement for heart rate (default: typically "bpm")
 * @property cadenceUnit - Unit of measurement for cadence (default: typically "rpm")
 */

export default function MyPerformanceCard({
  trainingDate,
  avgPower,
  distance,
  elapsedTime,
  pausedTime,
  startTime,
  endTime,
  avgHeartRate,
  avgSpeed,
  avgCadence,
  coachFeedback,
  powerUnit = "w",
  distanceUnit = "km",
  speedUnit = "km/h",
  heartRateUnit = "bpm",
  cadenceUnit = "rpm",
}: MyPerformanceCardProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <View>
      {/* Training Date Display */}
      {trainingDate && (
        <View
          className={`border-l-4 p-3 rounded-md mb-4 ${
            isDark ? "bg-blue-950 border-blue-400" : "bg-blue-50 border-blue-600"
          }`}
        >
          <Text
            className={`text-xs font-semibold mb-1 ${
              isDark ? "text-blue-300" : "text-blue-600"
            }`}
          >
            TRAINING DATE
          </Text>
          <Text
            className={`text-sm font-bold ${
              isDark ? "text-blue-50" : "text-blue-900"
            }`}
          >
            {formatFullDate(trainingDate)}
          </Text>
        </View>
      )}

      <View className="flex-row flex-wrap justify-between mb-4">
        {/* Tall Card: Power & Distance */}
        <View
          className={`w-[48%] p-3 rounded-lg mb-3 min-h-[100px] justify-center ${
            isDark ? "bg-slate-900" : "bg-gray-100"
          }`}
        >
          <View className="flex-row items-center gap-2">
            <Icon name="lightning-bolt" size={22} color="#ff9800" />
            <View>
              <Text
                className={`text-[13px] ${
                  isDark ? "text-slate-300" : "text-gray-600"
                }`}
              >
                Avg Power
              </Text>
              <Text
                className={`text-base font-bold mt-1 ${
                  isDark ? "text-slate-50" : "text-gray-900"
                }`}
              >
                {avgPower ?? "--"} {powerUnit}
              </Text>
            </View>
          </View>
          <View className="flex-row items-center gap-2 mt-2.5">
            <Icon name="map-marker-distance" size={22} color="#2196f3" />
            <View>
              <Text
                className={`text-[13px] ${
                  isDark ? "text-slate-300" : "text-gray-600"
                }`}
              >
                Distance
              </Text>
              <Text
                className={`text-base font-bold mt-1 ${
                  isDark ? "text-slate-50" : "text-gray-900"
                }`}
              >
                {distance ?? "--"} {distanceUnit}
              </Text>
            </View>
          </View>
        </View>

        {/* Tall Card: Elapsed/Paused Time */}
        <View
          className={`w-[48%] p-3 rounded-lg mb-3 min-h-[100px] justify-center ${
            isDark ? "bg-slate-900" : "bg-gray-100"
          }`}
        >
          <Text
            className={`text-[13px] ${
              isDark ? "text-slate-300" : "text-gray-600"
            }`}
          >
            Elapsed Time
          </Text>
          <Text
            className={`text-base font-bold mt-1 ${
              isDark ? "text-slate-50" : "text-gray-900"
            }`}
          >
            {formatDuration(elapsedTime)}
          </Text>
          <Text
            className={`text-[13px] mt-1.5 ${
              isDark ? "text-slate-300" : "text-gray-600"
            }`}
          >
            Paused Time
          </Text>
          <Text
            className={`text-base font-bold mt-1 ${
              isDark ? "text-slate-50" : "text-gray-900"
            }`}
          >
            {formatDuration(pausedTime)}
          </Text>
        </View>

        {/* Tall Card: Start/End Time */}
        <View
          className={`w-[48%] p-3 rounded-lg mb-3 min-h-[100px] justify-center ${
            isDark ? "bg-slate-900" : "bg-gray-100"
          }`}
        >
          <Text
            className={`text-[13px] ${
              isDark ? "text-slate-300" : "text-gray-600"
            }`}
          >
            Starting Time
          </Text>
          <Text
            className={`text-base font-bold mt-1 ${
              isDark ? "text-slate-50" : "text-gray-900"
            }`}
          >
            {formatTime(startTime)}
          </Text>
          <Text
            className={`text-[13px] mt-1.5 ${
              isDark ? "text-slate-300" : "text-gray-600"
            }`}
          >
            Ending Time
          </Text>
          <Text
            className={`text-base font-bold mt-1 ${
              isDark ? "text-slate-50" : "text-gray-900"
            }`}
          >
            {formatTime(endTime)}
          </Text>
        </View>

        {/* Standard Card: Heart Rate */}
        <View
          className={`w-[48%] p-3 rounded-lg mb-3 items-start ${
            isDark ? "bg-slate-900" : "bg-gray-100"
          }`}
        >
          <Icon name="heart-pulse" size={22} color="#e53935" />
          <Text
            className={`text-[13px] mt-1 ${
              isDark ? "text-slate-300" : "text-gray-600"
            }`}
          >
            Avg Heart Rate
          </Text>
          <Text
            className={`text-base font-bold mt-1 ${
              isDark ? "text-slate-50" : "text-gray-900"
            }`}
          >
            {avgHeartRate ?? "--"} {heartRateUnit}
          </Text>
        </View>

        {/* Standard Card: Speed */}
        <View
          className={`w-[48%] p-3 rounded-lg mb-3 items-start ${
            isDark ? "bg-slate-900" : "bg-gray-100"
          }`}
        >
          <Icon name="speedometer" size={22} color="#4caf50" />
          <Text
            className={`text-[13px] mt-1 ${
              isDark ? "text-slate-300" : "text-gray-600"
            }`}
          >
            Avg Speed
          </Text>
          <Text
            className={`text-base font-bold mt-1 ${
              isDark ? "text-slate-50" : "text-gray-900"
            }`}
          >
            {avgSpeed ?? "--"} {speedUnit}
          </Text>
        </View>

        {/* Standard Card: Cadence */}
        <View
          className={`w-[48%] p-3 rounded-lg mb-3 items-start ${
            isDark ? "bg-slate-900" : "bg-gray-100"
          }`}
        >
          <Icon name="repeat" size={22} color="#9c27b0" />
          <Text
            className={`text-[13px] mt-1 ${
              isDark ? "text-slate-300" : "text-gray-600"
            }`}
          >
            Avg Cadence
          </Text>
          <Text
            className={`text-base font-bold mt-1 ${
              isDark ? "text-slate-50" : "text-gray-900"
            }`}
          >
            {avgCadence ?? "--"} {cadenceUnit}
          </Text>
        </View>
      </View>

      {coachFeedback && (
        <View
          className={`border-l-4 p-3 rounded-md mb-8 ${
            isDark
              ? "bg-rose-950 border-rose-500"
              : "bg-red-50 border-red-600"
          }`}
        >
          <Text
            className={`font-bold mb-1 ${
              isDark ? "text-slate-50" : "text-gray-900"
            }`}
          >
            📝 Coach&apos;s feedback
          </Text>
          <Text
            className={isDark ? "text-slate-200" : "text-gray-800"}
          >
            {coachFeedback}
          </Text>
        </View>
      )}
    </View>
  );
}