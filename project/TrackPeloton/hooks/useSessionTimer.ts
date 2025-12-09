import { useEffect, useState } from 'react';

/**
 * Custom React hook for managing training session time tracking.
 *
 * Provides accurate session timing with start, stop, and reset functionality.
 * The timer automatically updates every second when active and provides
 * both elapsed time and session start timestamp.
 *
 * @returns {Object} Session timer object
 * @returns {number | null} sessionStartTime - Timestamp (ms) when session started, null if not active
 * @returns {number} elapsedTime - Elapsed time since session start in seconds
 * @returns {Function} startSession - Function to start the session timer
 * @returns {Function} stopSession - Function to stop and reset the session timer
 * @returns {Function} resetSession - Function to reset the timer and start counting from zero
 * @returns {boolean} isSessionActive - Boolean indicating if a session is currently active
 *
 * @example
 * ```tsx
 * import { useSessionTimer } from '@/hooks/useSessionTimer';
 * import { formatTimeDuration } from '@/_utils/bleDataParsers';
 *
 * function SessionTracker() {
 *   const {
 *     elapsedTime,
 *     startSession,
 *     stopSession,
 *     resetSession,
 *     isSessionActive
 *   } = useSessionTimer();
 *
 *   return (
 *     <View>
 *       <Text>Time: {formatTimeDuration(elapsedTime)}</Text>
 *       <Text>Status: {isSessionActive ? 'Active' : 'Inactive'}</Text>
 *
 *       {!isSessionActive ? (
 *         <Button onPress={startSession} title="Start Session" />
 *       ) : (
 *         <>
 *           <Button onPress={stopSession} title="Stop Session" />
 *           <Button onPress={resetSession} title="Reset Timer" />
 *         </>
 *       )}
 *     </View>
 *   );
 * }
 * ```
 *
 * @example
 * ```tsx
 * // Integration with device monitoring
 * const { elapsedTime, startSession, stopSession } = useSessionTimer();
 * const { updateTimeDuration } = useDeviceMonitoring();
 * const { connectToDevice, connectedDevices } = useBluetooth();
 *
 * // Start session when first device connects
 * const handleConnect = async (device) => {
 *   const success = await connectToDevice(device);
 *   if (success && connectedDevices.length === 0) {
 *     startSession();
 *   }
 * };
 *
 * // Sync elapsed time with live data
 * useEffect(() => {
 *   updateTimeDuration(elapsedTime);
 * }, [elapsedTime]);
 *
 * // Stop session when all devices disconnect
 * const handleDisconnectAll = async () => {
 *   await disconnectAllDevices();
 *   stopSession();
 * };
 * ```
 *
 * @remarks
 * - Timer updates automatically every second when active
 * - Provides millisecond precision for start time
 * - Elapsed time is calculated dynamically to avoid drift
 * - Cleanup is automatic on component unmount
 * - Safe to call start/stop multiple times
 * - Reset function restarts the timer from zero
 *
 * Timer Behavior:
 * - `startSession()`: Starts timer from current time
 * - `stopSession()`: Stops timer and resets elapsed time to 0
 * - `resetSession()`: Resets start time to now, keeping timer running
 * - `isSessionActive`: True when timer is running, false otherwise
 */
export const useSessionTimer = () => {
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);

  useEffect(() => {
    let timeInterval: NodeJS.Timeout;

    if (sessionStartTime) {
      timeInterval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - sessionStartTime) / 1000);
        setElapsedTime(elapsed);
      }, 1000);
    }

    return () => {
      if (timeInterval) clearInterval(timeInterval);
    };
  }, [sessionStartTime]);

  /**
   * Starts the session timer from the current timestamp.
   *
   * @remarks
   * - Sets session start time to current timestamp (Date.now())
   * - Timer begins counting automatically
   * - Safe to call multiple times (will reset to current time)
   * - Sets isSessionActive to true
   */
  const startSession = () => {
    setSessionStartTime(Date.now());
  };

  /**
   * Stops the session timer and resets all values.
   *
   * @remarks
   * - Sets sessionStartTime to null
   * - Resets elapsedTime to 0
   * - Sets isSessionActive to false
   * - Automatically clears the interval
   */
  const stopSession = () => {
    setSessionStartTime(null);
    setElapsedTime(0);
  };

  /**
   * Resets the session timer to start counting from zero again.
   *
   * @remarks
   * - Sets sessionStartTime to current timestamp
   * - Resets elapsedTime to 0
   * - Keeps timer running (isSessionActive remains true)
   * - Useful for lap timing or restarting without stopping
   */
  const resetSession = () => {
    setSessionStartTime(Date.now());
    setElapsedTime(0);
  };

  return {
    sessionStartTime,
    elapsedTime,
    startSession,
    stopSession,
    resetSession,
    isSessionActive: sessionStartTime !== null,
  };
};
