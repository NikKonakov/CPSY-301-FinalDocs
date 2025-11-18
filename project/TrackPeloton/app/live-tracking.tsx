import { liveTrackingStyles } from "@/_utils/css";
import AthleteSelect from "@/components/AthleteSelect";
import LiveSessionHeader from "@/components/LiveSessionHeader";
import { getDocument, getDocuments, DB, setDocument } from "@/firebase/firestoreFunctions";
import { FirebaseAthleteUser } from "@/types/authTypes";
import { Athlete } from "@/types/liveTrackingTypes";
import { Team } from "@/types/teamsTypes";
import { Buffer } from "buffer";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Modal,
  Permission,
  PermissionsAndroid,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { BleManager } from "react-native-ble-plx";
import { useLocalSearchParams } from "expo-router";
import { collection, query, where, addDoc, doc, onSnapshot } from "@react-native-firebase/firestore";
import { Icon } from "@/components/ui/icon";
import { Pause, Play, RefreshCw } from "lucide-react-native";


// Enable test logging for development
const IS_TEST_LOGGING_ENABLED = false;

const Livetracking = () => {
  // Get session parameters from navigation
  const params = useLocalSearchParams();
  // Normalize params - useLocalSearchParams can return arrays or strings
  const sessionId = Array.isArray(params.sessionId) ? params.sessionId[0] : params.sessionId;
  const eventId = Array.isArray(params.eventId) ? params.eventId[0] : params.eventId;
  const sessionTitle = Array.isArray(params.sessionTitle) ? params.sessionTitle[0] : params.sessionTitle;
  
  // useRef hook: Creates a persistent refrence to BLE Manager
  const bleManagerRef = useRef(new BleManager());
  // useState hook: Manages the state of the devices array
  const [devices, setDevices] = useState<any[]>([]);
  // Simple state management
  const [connectedDevices, setConnectedDevices] = useState<any[]>([]);
  const [isScanning, setIsScanning] = useState(false);

  // Athlete data state
  // State Management - Athlete selection dropdown
  // "ahtlete" state for team members
  // "loadingAthletes" state for loading athletes
  // "athleteOpen" state for opening the athlete selection dropdown
  // "athleteId" state for the selected athlete id
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [loadingAthletes, setLoadingAthletes] = useState(true);
  
  // Dropdown state for athlete selection
  const [athleteOpen, setAthleteOpen] = useState(false);
  const [athleteId, setAthleteId] = useState<string | null>(null);

  // Tracking state
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const [showDeviceModal, setShowDeviceModal] = useState(false);
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);

  // Tracking status - ( Device connetion status )
  const [trackingStatus, setTrackingStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');

  // Live data from all sensors
  const [liveData, setLiveData] = useState({
    heartRate: 0,
    cadence: 0,
    power: 0,
    speed: 0,
    timeDuration: 0,
  });

  // Track if athlete's document exists in Firebase (for 2-second logging)
  const [athleteDataExists, setAthleteDataExists] = useState(false);

  // ========== NEW: Ref to access current liveData in interval callbacks ==========
  // This ref stores the latest liveData value so we can access it inside
  // the setInterval callback without creating stale closures
  const liveDataRef = useRef(liveData);
  useEffect(() => {
    liveDataRef.current = liveData;
  }, [liveData]);

  // Aggregation for averages (sums and sample counts)
  const metricsAggRef = useRef({
    hrSum: 0,
    hrCount: 0,
    cadenceSum: 0,
    cadenceCount: 0,
    powerSum: 0,
    powerCount: 0,
    speedSum: 0,
    speedCount: 0,
  });

  useEffect(() => {
    const requestBluetoothPermissions = async () => {
      try {
        if (Platform.OS === "android") {
          let permissionsToRequest: Permission[] = [];
          // API 31+ (Android 12+)
          if (Platform.Version >= 31) {
            // If location is needed for BLE scanning, include these:
            permissionsToRequest.push(
              PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
            );
            permissionsToRequest.push(
              PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION
            );
            // BLUETOOTH_SCAN and BLUETOOTH_CONNECT only on API 31+
            permissionsToRequest.push(
              PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN
            );
            permissionsToRequest.push(
              PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT
            );
          } else {
            // On lower APIs, only location permissions are needed
            permissionsToRequest.push(
              PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
            );
            permissionsToRequest.push(
              PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION
            );
          }

          const granted =
            await PermissionsAndroid.requestMultiple(permissionsToRequest);
          const allGranted = Object.values(granted).every(
            (permission) => permission === PermissionsAndroid.RESULTS.GRANTED
          );

          if (!allGranted) {
            Alert.alert(
              "Permissions Required",
              "Bluetooth permissions are required to scan for devices."
            );
            return false;
          }
        }
        return true;
      } catch (error) {
        console.error("Permission request error:", error);
        return false;
      }
    };

    requestBluetoothPermissions();
    return () => {
      // Cleanup BLE manager and stop scans to prevent leaks
      try {
        bleManagerRef.current.stopDeviceScan();
      } catch (e) {
        // Ignore if scan was not running
        console.error("Error stopping scan:", e);
      }
      bleManagerRef.current.destroy();
    };
  }, []);

  // Global time tracking effect
  useEffect(() => {
    let timeInterval: NodeJS.Timeout;

    if (sessionStartTime) {
      timeInterval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - sessionStartTime) / 1000);
        setLiveData((prev) => ({ ...prev, timeDuration: elapsed }));
      }, 1000);
    }

    return () => {
      if (timeInterval) clearInterval(timeInterval);
    };
  }, [sessionStartTime]);

  // ========== NEW: Read athlete's live data from Firebase ==========
  // Harry Chu - 2025-11-15
  // This effect listens to Firebase for the selected athlete's live data
  // When an athlete is selected, it queries the document directly: liveData/{athleteId}
  // Then verifies the id field inside the document matches the athleteId
  // This allows coaches to see data from athletes' own devices (connectDevice/index.tsx)
  useEffect(() => {
    let unsubscribe: (() => void) | null = null;

    // Only listen if athlete is selected
    if (athleteId) {
      console.log(`[ATHLETE LIVE DATA] ========== STARTING LISTENER ==========`);
      console.log(`[ATHLETE LIVE DATA] Athlete ID: "${athleteId}" (type: ${typeof athleteId})`);
      console.log(`[ATHLETE LIVE DATA] Querying document directly: liveData/${athleteId}`);
      
      // Query document directly by ID (simpler and more reliable than where query)
      const livedataDocRef = doc(DB, "liveData", athleteId);
      
      console.log(`[ATHLETE LIVE DATA] Setting up onSnapshot listener for document: liveData/${athleteId}`);
      
      // Listen for real-time updates from athlete's device
      unsubscribe = onSnapshot(
        livedataDocRef,
        (docSnapshot) => {
          const timestamp = new Date().toISOString();
          console.log(`[ATHLETE LIVE DATA] ========== SNAPSHOT RECEIVED [${timestamp}] ==========`);
          console.log(`[ATHLETE LIVE DATA] Document exists: ${docSnapshot.exists()}`);
          console.log(`[ATHLETE LIVE DATA] Document ID: ${docSnapshot.id}`);
          
          if (docSnapshot.exists()) {
            const data = docSnapshot.data();
            console.log(`[ATHLETE LIVE DATA] Document data:`, data);
            console.log(`[ATHLETE LIVE DATA] Data id field: "${data?.id}" (type: ${typeof data?.id}), Athlete ID: "${athleteId}" (type: ${typeof athleteId})`);
            
            // Verify the id field matches the athlete ID
            if (data && String(data.id) === String(athleteId)) {
              console.log(`[ATHLETE LIVE DATA] ✓ ID field matches! Setting athleteDataExists = true`);
              setAthleteDataExists(true); // Mark that athlete's data exists
              
              // Start session timer if it hasn't started yet
              if (!sessionStartTime) {
                console.log(`[ATHLETE LIVE DATA] Starting session timer for athlete tracking`);
                setSessionStartTime(Date.now());
              }
              
              if (data) {
                console.log(`[ATHLETE LIVE DATA] Document id field matches athlete ID: ${athleteId}`);
                console.log(`[ATHLETE LIVE DATA] Full Firebase document structure:`, {
                  documentId: docSnapshot.id,
                  HR: data.HR ?? 0,
                  Cadence: data.Cadence ?? 0,
                  Power: data.Power ?? 0,
                  Speed: data.Speed ?? 0,
                  Distance: data.Distance ?? 0,
                  Duration: data.Duration ?? 0,
                  id: data.id ?? 0,
                });
                console.log(`[ATHLETE LIVE DATA] Parsed values (with defaults):`, {
                  HR: data.HR || 0,
                  Cadence: data.Cadence || 0,
                  Power: data.Power || 0,
                  Speed: data.Speed || 0,
                  Distance: data.Distance || 0,
                  Duration: data.Duration || 0,
                  id: data.id || docSnapshot.id,
                });
              }
              
              // Update liveData with athlete's data from their device
              // Always update when athlete data exists (local devices will override if connected)
              // Note: Firebase field names are capitalized (Cadence, Power, Speed, etc.)
              // Note: timeDuration uses local session timer, not Firebase Duration
              if (data) {
                console.log(`[ATHLETE LIVE DATA] Athlete ID ${athleteId} matches document id field - updating liveData and displaying on grid`);
                setLiveData((prev) => ({
                  ...prev,
                  heartRate: data.HR || 0, // Firebase uses 'HR' field
                  cadence: data.Cadence || 0, // Firebase uses 'Cadence' (capital C)
                  power: data.Power || 0, // Firebase uses 'Power' (capital P)
                  speed: data.Speed || 0, // Firebase uses 'Speed' (capital S)
                  // Keep local timeDuration - don't overwrite with Firebase Duration
                  // timeDuration is managed by local session timer that starts when session begins
                }));
                console.log(`[ATHLETE LIVE DATA] Data now displayed on grid:`, {
                  heartRate: data.HR || 0,
                  cadence: data.Cadence || 0,
                  power: data.Power || 0,
                  speed: data.Speed || 0,
                  timeDuration: liveData.timeDuration, // Show current local timer value
                });
              }
            } else {
              console.log(`[ATHLETE LIVE DATA] ✗ ID field does NOT match!`);
              console.log(`[ATHLETE LIVE DATA] Expected: "${athleteId}", Got: "${data?.id}"`);
              setAthleteDataExists(false);
            }
          } else {
            // Document doesn't exist at this path
            setAthleteDataExists(false);
            console.log(`[ATHLETE LIVE DATA] ✗ Document does NOT exist at: liveData/${athleteId}`);
            console.log(`[ATHLETE LIVE DATA] Please verify in Firebase Console:`);
            console.log(`[ATHLETE LIVE DATA] 1. Collection name is exactly "liveData" (case-sensitive)`);
            console.log(`[ATHLETE LIVE DATA] 2. Document ID is exactly "${athleteId}" (case-sensitive)`);
            console.log(`[ATHLETE LIVE DATA] 3. Document has an "id" field with value "${athleteId}"`);
            
            if (connectedDevices.length === 0) {
              setLiveData({
                heartRate: 0,
                cadence: 0,
                power: 0,
                speed: 0,
                timeDuration: liveData.timeDuration, // Keep existing time
              });
            }
          }
        },
        (error: any) => {
          console.error("[ATHLETE LIVE DATA] ========== ERROR IN SNAPSHOT ==========");
          console.error("[ATHLETE LIVE DATA] Error listening to athlete live data:", error);
          console.error("[ATHLETE LIVE DATA] Error code:", error?.code);
          console.error("[ATHLETE LIVE DATA] Error message:", error?.message);
          console.error("[ATHLETE LIVE DATA] Error details:", JSON.stringify(error, null, 2));
          if (error?.code === 'permission-denied') {
            console.error("[ATHLETE LIVE DATA] PERMISSION DENIED - Check Firebase security rules for 'liveData' collection");
            console.error("[ATHLETE LIVE DATA] Required rule: allow read: if true; (or your auth rules)");
          }
          setAthleteDataExists(false);
        }
      );
    }

    // Cleanup: Unsubscribe when athlete changes or component unmounts
    return () => {
      if (unsubscribe) {
        console.log(`[ATHLETE LIVE DATA] Stopping listener for athlete: ${athleteId || 'none'}`);
        unsubscribe();
      }
      // Reset athleteDataExists when athlete changes
      setAthleteDataExists(false);
    };
  }, [athleteId, connectedDevices.length]);

  // ========== NEW: Log athlete live data every 2 seconds ==========
  // This effect sets up an interval that logs the current liveData every 2 seconds
  // when an athlete is selected and their data exists in Firebase
  useEffect(() => {
    let logInterval: NodeJS.Timeout | null = null;

    if (athleteId && athleteDataExists) {
      // Athlete is selected and their document exists - start logging every 2 seconds
      console.log(`[ATHLETE LIVE DATA] Starting 2-second logging for athlete ${athleteId}`);
      
      logInterval = setInterval(() => {
        // Use liveDataRef to get the latest data without stale closures
        const currentData = liveDataRef.current;
        console.log(`[ATHLETE LIVE DATA] 2-second log for athlete ${athleteId}:`, {
          heartRate: currentData.heartRate,
          cadence: currentData.cadence,
          power: currentData.power,
          speed: currentData.speed,
          timeDuration: currentData.timeDuration,
          timestamp: new Date().toISOString(),
        });
      }, 2000); // Log every 2 seconds (2000 milliseconds)
    }

    // Cleanup: Clear interval when athlete changes or component unmounts
    return () => {
      if (logInterval) {
        clearInterval(logInterval);
        console.log(`[ATHLETE LIVE DATA] Stopped 2-second logging for athlete: ${athleteId || 'none'}`);
      }
    };
  }, [athleteId, athleteDataExists]);

  // ========== NEW: Update Firebase per second when athlete is connected to sensors ==========
  // This effect sets up an interval that updates Firebase every second with the current
  // live sensor data when an athlete is connected to sensors (coach's local devices)
  useEffect(() => {
    let firebaseUpdateInterval: NodeJS.Timeout;

    // Only update if ALL conditions are met:
    // 1. Athlete is selected (athleteId exists)
    // 2. At least one device is connected (connectedDevices.length > 0)
    // 3. Session is not paused (!paused)
    // 4. Session has started (sessionStartTime exists)
    if (athleteId && connectedDevices.length > 0 && !paused && sessionStartTime) {
      // Set up interval to run every 1000ms (1 second)
      firebaseUpdateInterval = setInterval(async () => {
        try {
          // Access current liveData via ref to avoid stale closures
          // (The ref always has the latest value, even inside the interval callback)
          const currentData = liveDataRef.current;
          
          // Calculate distance from current speed and duration
          // Formula: distance (km) = speed (km/h) × time (hours)
          // time (hours) = durationSeconds / 3600
          const durationSeconds = currentData.timeDuration || 0;
          const distance = currentData.speed > 0 
            ? parseFloat(((currentData.speed * (durationSeconds / 3600))).toFixed(2))
            : 0;

          // Update liveData collection in Firebase with current live metrics
          // This creates/updates a document at: liveData/{athleteId}
          // Note: Firebase field names are capitalized
          await setDocument(
            {
              id: athleteId,
              HR: currentData.heartRate, // Firebase uses 'HR' field
              Cadence: currentData.cadence, // Firebase uses 'Cadence' (capital C)
              Power: currentData.power, // Firebase uses 'Power' (capital P)
              Speed: currentData.speed, // Firebase uses 'Speed' (capital S)
              Distance: distance, // Firebase uses 'Distance' (capital D)
              Duration: currentData.timeDuration, // Firebase uses 'Duration' (capital D)
              updatedAt: new Date(),
            },
            "liveData"
          );

          // Optional: Log updates when test logging is enabled
          if (IS_TEST_LOGGING_ENABLED) {
            console.log("Updated Firebase with live data:", {
              athleteId,
              heartRate: currentData.heartRate,
              cadence: currentData.cadence,
              power: currentData.power,
              speed: currentData.speed,
              distance,
            });
          }
        } catch (error) {
          // Log errors but don't crash - the interval will continue running
          console.error("Failed to update Firebase with live data:", error);
        }
      }, 1000); // Update every second (1000 milliseconds)
    }

    // Cleanup: Clear the interval when:
    // - Component unmounts
    // - Any dependency changes (athleteId, connectedDevices.length, paused, sessionStartTime)
    // This prevents memory leaks and unnecessary updates
    return () => {
      if (firebaseUpdateInterval) clearInterval(firebaseUpdateInterval);
    };
  }, [athleteId, connectedDevices.length, paused, sessionStartTime]);

  // Log navigation parameters for debugging
  useEffect(() => {
    console.log("Navigation params - sessionId:", sessionId, "eventId:", eventId, "sessionTitle:", sessionTitle);
  }, [sessionId, eventId, sessionTitle]);

  // Fetch team members using teamId from session
  const fetchAthletes = async () => {
    try {
      setLoadingAthletes(true);

      // eventId is actually the sessionId (document ID) - use whichever is provided
      const actualSessionId = sessionId ? String(sessionId) : (eventId ? String(eventId) : null);

      if (!actualSessionId) {
        console.log("No sessionId or eventId provided, skipping fetch");
        setAthletes([]);
        setLoadingAthletes(false);
        return;
      }

      // Fetch session by sessionId (eventId is treated as sessionId)
      console.log("Fetching session with sessionId:", actualSessionId);
      const session = await getDocument<any>(actualSessionId, "teamSessions");
      
      if (!session) {
        console.log("Session not found with id:", actualSessionId);
        setAthletes([]);
        return;
      }

      console.log("Session found:", session);
      console.log("Session data:", JSON.stringify(session, null, 2));
      const teamId = session.teamId;
      
      if (!teamId) {
        console.log("No teamId found in session");
        console.log("Available session keys:", Object.keys(session));
        setAthletes([]);
        return;
      }

      console.log("TeamId from session:", teamId);
      
      // Fetch team by teamId
      const team = await getDocument<Team>(teamId, "teams");
      
      if (!team) {
        console.log("Team not found with teamId:", teamId);
        setAthletes([]);
        return;
      }

      console.log("Team found:", team);
      console.log("Team memberIds:", team.memberIds);
      
      if (!team.memberIds || team.memberIds.length === 0) {
        console.log("No memberIds found in team");
        setAthletes([]);
        return;
      }

      // Fetch all team members
      const teamMembers = await getDocuments<FirebaseAthleteUser>(
        "authUsers",
        query(
          collection(DB, "authUsers"), 
          where("id", "in", team.memberIds)
        )
      );
      
      console.log("Team members:", teamMembers);
      
      // Convert to Athlete format
      const memberList: Athlete[] = teamMembers.map(user => ({
        id: user.id,
        name: user.name || "Unknown Member"
      }));
      
      setAthletes(memberList);
    } catch (error) {
      console.error("Failed to fetch team members:", error);
      Alert.alert("Error", "Failed to load team members. Please try again.");
      setAthletes([]);
    } finally {
      setLoadingAthletes(false);
    }
  };

  // Load team members when sessionId or eventId changes
  useEffect(() => {
    fetchAthletes();
  }, [sessionId, eventId]);


  const scanForDevices = () => {
    if (isScanning) {
      stopScan();
      return;
    }

    setDevices([]);
    setIsScanning(true);
    setShowDeviceModal(true);

    bleManagerRef.current.startDeviceScan(
      null,
      null,
      (error: any, device: any) => {
        if (error) {
          setIsScanning(false);
          return;
        }

        if (device && device.name) {
          setDevices((prevDevices: any[]) => {
            const exists = prevDevices.some((d) => d.id === device.id);
            if (!exists) {
              return [...prevDevices, device];
            }
            return prevDevices;
          });
        }
      }
    );
  };

  const stopScan = () => {
    bleManagerRef.current.stopDeviceScan();
    setIsScanning(false);
  };

  const connectToDevice = async (device: any) => {
    try {
      setTrackingStatus('connecting');
      await device.connect();

      // Add device to connected list
      setConnectedDevices((prev) => [...prev, device]);

      // Start session timer when first device connects
      if (connectedDevices.length === 0) {
        setSessionStartTime(Date.now());
        // reset aggregations for a fresh session
        metricsAggRef.current = {
          hrSum: 0,
          hrCount: 0,
          cadenceSum: 0,
          cadenceCount: 0,
          powerSum: 0,
          powerCount: 0,
          speedSum: 0,
          speedCount: 0,
        };
      }

      setShowDeviceModal(false);
      setTrackingStatus('connected');

      // Start monitoring this device
      await startDeviceMonitoring(device);
    } catch (error) {
      console.error("Failed to connect to device:", error);
      setTrackingStatus('disconnected');
    }
  };

  const disconnectDevice = async (device: any) => {
    try {
      await device.cancelConnection();
      setConnectedDevices((prev) => {
        const newConnectedDevices = prev.filter((d) => d.id !== device.id);
        // Update tracking status based on remaining connected devices
        if (newConnectedDevices.length === 0) {
          setTrackingStatus('disconnected');
        }
        return newConnectedDevices;
      });
    } catch (error) {
      console.error("Failed to disconnect:", error);
    }
  };

  const disconnectAllDevices = async () => {
    for (const device of connectedDevices) {
      await disconnectDevice(device);
    }
    setLiveData({
      heartRate: 0,
      cadence: 0,
      power: 0,
      speed: 0,
      timeDuration: 0,
    });
    setSessionStartTime(null);
    setTrackingStatus('disconnected');
    // reset aggregations
    metricsAggRef.current = {
      hrSum: 0,
      hrCount: 0,
      cadenceSum: 0,
      cadenceCount: 0,
      powerSum: 0,
      powerCount: 0,
      speedSum: 0,
      speedCount: 0,
    };
  };

  const addMoreSensors = () => {
    setShowDeviceModal(true);
    scanForDevices();
  };

  const startDeviceMonitoring = async (device: any) => {
    try {
      if (IS_TEST_LOGGING_ENABLED)
        console.log("Starting device monitoring for:", device.name);
      await device.discoverAllServicesAndCharacteristics();

      // Get all available services
      const services = await device.services();
      if (IS_TEST_LOGGING_ENABLED)
        console.log(
          "Available services:",
          services.map((s: any) => s.uuid)
        );

      // Simple device type detection
      const deviceName = (device.name || "").toLowerCase();
      const isCadenceDevice = deviceName.includes("cadence");
      const isSpeedDevice = deviceName.includes("speed");

      // Standard Bluetooth SIG Service UUIDs
      const HEART_RATE_SERVICE = "0000180D-0000-1000-8000-00805F9B34FB";
      const CYCLING_SPEED_CADENCE_SERVICE = "00001816-0000-1000-8000-00805F9B34FB";
      const CYCLING_POWER_SERVICE = "00001818-0000-1000-8000-00805F9B34FB";

      // Standard Bluetooth SIG Characteristic UUIDs
      const HEART_RATE_CHARACTERISTIC = "00002A37-0000-1000-8000-00805F9B34FB";
      const CYCLING_SPEED_CADENCE_CHARACTERISTIC = "00002A5B-0000-1000-8000-00805F9B34FB";
      const CYCLING_POWER_CHARACTERISTIC = "00002A63-0000-1000-8000-00805F9B34FB";

      // Find and monitor heart rate
      try {
        for (const service of services) {
          if (
            service.uuid.toLowerCase().includes("180d") ||
            service.uuid === HEART_RATE_SERVICE
          ) {
            if (IS_TEST_LOGGING_ENABLED)
              console.log("Found heart rate service:", service.uuid);
            const characteristics = await service.characteristics();
            if (IS_TEST_LOGGING_ENABLED)
              console.log(
                "Heart rate characteristics:",
                characteristics.map((c: any) => c.uuid)
              );

            for (const char of characteristics) {
              if (
                char.uuid.toLowerCase().includes("2a37") ||
                char.uuid === HEART_RATE_CHARACTERISTIC
              ) {
                if (IS_TEST_LOGGING_ENABLED)
                  console.log(
                    "Setting up heart rate monitoring on characteristic:",
                    char.uuid
                  );
                char.monitor((error: any, characteristic: any) => {
                  if (error) {
                    console.error("Heart rate monitoring error:", error);
                    return;
                  }
                  if (characteristic && characteristic.value) {
                    const heartRate = parseHeartRateData(characteristic.value);
                    if (IS_TEST_LOGGING_ENABLED)
                      console.log("Real heart rate data received:", heartRate);

                    // Update live data (respect pause)
                    if (!pausedRef.current) {
                      setLiveData((prev) => ({ ...prev, heartRate }));
                      if (heartRate > 0) {
                        metricsAggRef.current.hrSum += heartRate;
                        metricsAggRef.current.hrCount += 1;
                      }
                    }
                  }
                });
              }
            }
          }
        }
      } catch (error) {
        console.error("Heart rate service not available:", error);
      }

      // Find and monitor cycling speed and cadence (separate sensors)
      try {
        for (const service of services) {
          if (
            service.uuid.toLowerCase().includes("1816") ||
            service.uuid === CYCLING_SPEED_CADENCE_SERVICE
          ) {
            if (IS_TEST_LOGGING_ENABLED)
              console.log("Found speed/cadence service:", service.uuid);
            const characteristics = await service.characteristics();
            if (IS_TEST_LOGGING_ENABLED)
              console.log(
                "Speed/cadence characteristics:",
                characteristics.map((c: any) => c.uuid)
              );

            for (const char of characteristics) {
              if (
                char.uuid.toLowerCase().includes("2a5b") ||
                char.uuid === CYCLING_SPEED_CADENCE_CHARACTERISTIC
              ) {
                if (IS_TEST_LOGGING_ENABLED)
                  console.log(
                    "Setting up speed/cadence monitoring on characteristic:",
                    char.uuid
                  );
                char.monitor((error: any, characteristic: any) => {
                  if (error) {
                    console.error("Speed/cadence monitoring error:", error);
                    return;
                  }
                  if (characteristic && characteristic.value) {
                    // Detect sensor type and parse accordingly
                    if (isSpeedDevice) {
                      const speed = parseSpeedData(characteristic.value);
                      if (IS_TEST_LOGGING_ENABLED)
                        console.log("Speed data received:", speed);
                      
                      if (speed > 0 && !pausedRef.current) {
                        setLiveData((prev) => ({ ...prev, speed }));
                        metricsAggRef.current.speedSum += speed;
                        metricsAggRef.current.speedCount += 1;
                      }
                    } else if (isCadenceDevice) {
                      const cadence = parseCadenceData(characteristic.value);
                      if (IS_TEST_LOGGING_ENABLED)
                        console.log("Cadence data received:", cadence);
                      
                      if (cadence > 0 && !pausedRef.current) {
                        setLiveData((prev) => ({ ...prev, cadence }));
                        metricsAggRef.current.cadenceSum += cadence;
                        metricsAggRef.current.cadenceCount += 1;
                      }
                    } else {
                      // Fallback: try both parsers for unknown devices
                      const speed = parseSpeedData(characteristic.value);
                      const cadence = parseCadenceData(characteristic.value);
                      
                      if (IS_TEST_LOGGING_ENABLED)
                        console.log("Unknown device - trying both parsers:", {
                          speed,
                          cadence,
                        });

                      if (!pausedRef.current) {
                        setLiveData((prev) => {
                          const newData = { ...prev };
                          if (speed > 0) {
                            newData.speed = speed;
                            metricsAggRef.current.speedSum += speed;
                            metricsAggRef.current.speedCount += 1;
                          }
                          if (cadence > 0) {
                            newData.cadence = cadence;
                            metricsAggRef.current.cadenceSum += cadence;
                            metricsAggRef.current.cadenceCount += 1;
                          }
                          return newData;
                        });
                      }
                    }
                  }
                });
              }
            }
          }
        }
      } catch (error) {
        console.error("Speed/cadence service not available:", error);
      }

      // Find and monitor cycling power
      try {
        for (const service of services) {
          if (
            service.uuid.toLowerCase().includes("1818") ||
            service.uuid === CYCLING_POWER_SERVICE
          ) {
            if (IS_TEST_LOGGING_ENABLED)
              console.log("Found power service:", service.uuid);
            const characteristics = await service.characteristics();
            if (IS_TEST_LOGGING_ENABLED)
              console.log(
                "Power characteristics:",
                characteristics.map((c: any) => c.uuid)
              );

            for (const char of characteristics) {
              if (
                char.uuid.toLowerCase().includes("2a63") ||
                char.uuid === CYCLING_POWER_CHARACTERISTIC
              ) {
                if (IS_TEST_LOGGING_ENABLED)
                  console.log(
                    "Setting up power monitoring on characteristic:",
                    char.uuid
                  );
                char.monitor((error: any, characteristic: any) => {
                  if (error) {
                    console.error("Power monitoring error:", error);
                    return;
                  }
                  if (characteristic && characteristic.value) {
                    const power = parsePowerData(characteristic.value);
                    if (IS_TEST_LOGGING_ENABLED)
                      console.log("Real power data received:", power);

                    // Update live data (respect pause)
                    if (!pausedRef.current) {
                      setLiveData((prev) => ({ ...prev, power }));
                      if (power > 0) {
                        metricsAggRef.current.powerSum += power;
                        metricsAggRef.current.powerCount += 1;
                      }
                    }
                  }
                });
              }
            }
          }
        }
      } catch (error) {
        console.error("Power service not available:", error);
      }

      // Time tracking is handled globally, not per device

      // Fallback: Try to monitor all characteristics for any data
      if (IS_TEST_LOGGING_ENABLED)
        console.log(
          "Setting up fallback monitoring for all characteristics..."
        );
      for (const service of services) {
        try {
          const characteristics = await service.characteristics();
          for (const char of characteristics) {
            if (char.isNotifiable || char.isIndicatable) {
              if (IS_TEST_LOGGING_ENABLED)
                console.log(
                  "Monitoring characteristic:",
                  char.uuid,
                  "in service:",
                  service.uuid
                );
              char.monitor((error: any, characteristic: any) => {
                if (error) {
                  console.error(
                    "Fallback monitoring error for",
                    char.uuid,
                    ":",
                    error
                  );
                  return;
                }
                if (characteristic && characteristic.value) {
                  if (IS_TEST_LOGGING_ENABLED)
                    console.log(
                      "Fallback data received from",
                      char.uuid,
                      ":",
                      characteristic.value
                    );
                  // Try to parse as different data types
                  try {
                    const bytes = new Uint8Array(characteristic.value);
                    if (bytes.length > 0) {
                      if (IS_TEST_LOGGING_ENABLED)
                        console.log("Raw data bytes:", Array.from(bytes));
                    }
                  } catch (e) {
                    console.error("Could not parse raw data", e);
                  }
                }
              });
            }
          }
        } catch (error) {
          console.error(
            "Error setting up fallback monitoring for service:",
            service.uuid,
            error
          );
        }
      }

      // Check if no data received after 10 seconds
      setTimeout(() => {
        if (
          connectedDevices.length > 0 &&
          liveData.heartRate === 0 &&
          liveData.power === 0 &&
          liveData.speed === 0
        ) {
          Alert.alert(
            "No Data",
            "Connected but no live data received. Check your sensors.",
            [{ text: "OK" }]
          );
        }
      }, 10000);
    } catch (error) {
      console.error("Failed to start monitoring:", error);
    }
  };

  // Parse heart rate data from Bluetooth characteristic
  const parseHeartRateData = (data: any): number => {
    try {
      if (!data || data.length < 2) return 0;
      const bytes = Buffer.from(data, "base64");
      const flags = bytes[0];
      let heartRate = 0;

      if (flags & 0x01) {
        heartRate = bytes[1] | (bytes[2] << 8);
      } else {
        heartRate = bytes[1];
      }

      return heartRate > 0 && heartRate < 300 ? heartRate : 0;
    } catch (error) {
      console.error("Heart rate parsing error:", error);
      return 0;
    }
  };

  // Parse speed data from speed sensor
  const parseSpeedData = (data: any): number => {
    try {
      if (!data) return 0;
      const bytes = Buffer.from(data, "base64");
      if (IS_TEST_LOGGING_ENABLED)
        console.log("Speed sensor raw bytes:", Array.from(bytes));

      if (bytes.length < 1) return 0;
      const flags = bytes[0];

      let speed = 0;

      // Check if wheel data is present (bit 0)
      if (flags & 0x01 && bytes.length >= 7) {
        const wheelRevolutions =
          bytes[1] | (bytes[2] << 8) | (bytes[3] << 16) | (bytes[4] << 24);
        const lastWheelEventTime = bytes[5] | (bytes[6] << 8);
        if (IS_TEST_LOGGING_ENABLED)
          console.log("Wheel data:", { wheelRevolutions, lastWheelEventTime });

        if (lastWheelEventTime > 0) {
          const wheelCircumference = 2.1; // meters
          const timeInSeconds = lastWheelEventTime / 1024;
          speed = (wheelRevolutions * wheelCircumference * 3.6) / timeInSeconds;
        }
      }

      // Alternative speed parsing for speed-only sensors
      if (speed === 0 && bytes.length >= 2) {
        const possibleSpeed1 = bytes[1] | (bytes[2] << 8);
        const possibleSpeed2 = bytes[1];
        
        if (IS_TEST_LOGGING_ENABLED)
          console.log("Trying alternative speed parsing:", {
            bytes: Array.from(bytes),
            method1: possibleSpeed1,
            method2: possibleSpeed2,
          });

        if (possibleSpeed1 > 0 && possibleSpeed1 < 200) {
          speed = possibleSpeed1;
        } else if (possibleSpeed2 > 0 && possibleSpeed2 < 200) {
          speed = possibleSpeed2;
        }
      }

      if (IS_TEST_LOGGING_ENABLED)
        console.log("Parsed speed:", speed);
      return speed > 0 && speed < 200 ? speed : 0;
    } catch (error) {
      console.error("Speed parsing error:", error);
      return 0;
    }
  };

  // Parse cadence data from cadence sensor
  const parseCadenceData = (data: any): number => {
    try {
      if (!data) return 0;
      const bytes = Buffer.from(data, "base64");
      if (IS_TEST_LOGGING_ENABLED)
        console.log("Cadence sensor raw bytes:", Array.from(bytes));

      if (bytes.length < 1) return 0;
      const flags = bytes[0];

      let cadence = 0;

      // Check if crank data is present (bit 1)
      if (flags & 0x02 && bytes.length >= 11) {
        const crankRevolutions = bytes[7] | (bytes[8] << 8);
        const lastCrankEventTime = bytes[9] | (bytes[10] << 8);
        if (IS_TEST_LOGGING_ENABLED)
          console.log("Crank data:", { crankRevolutions, lastCrankEventTime });

        if (lastCrankEventTime > 0) {
          const timeInSeconds = lastCrankEventTime / 1024;
          cadence = (crankRevolutions * 60) / timeInSeconds;
        }
      }

      // Alternative cadence parsing for cadence-only sensors
      if (cadence === 0 && bytes.length >= 3) {
        const possibleCadence1 = bytes[1] | (bytes[2] << 8);
        const possibleCadence2 = bytes[2];
        const possibleCadence3 = bytes[1];

        if (IS_TEST_LOGGING_ENABLED)
          console.log("Trying alternative cadence parsing:", {
            bytes: Array.from(bytes),
            method1: possibleCadence1,
            method2: possibleCadence2,
            method3: possibleCadence3,
          });

        if (possibleCadence1 > 0 && possibleCadence1 < 300) {
          cadence = possibleCadence1;
        } else if (possibleCadence2 > 0 && possibleCadence2 < 300) {
          cadence = possibleCadence2;
        } else if (possibleCadence3 > 0 && possibleCadence3 < 300) {
          cadence = possibleCadence3;
        }
      }

      if (IS_TEST_LOGGING_ENABLED)
        console.log("Parsed cadence:", cadence);
      return cadence > 0 && cadence < 300 ? cadence : 0;
    } catch (error) {
      console.error("Cadence parsing error:", error);
      return 0;
    }
  };

  // Parse power data from Bluetooth characteristic
  const parsePowerData = (data: any): number => {
    try {
      if (!data || data.length < 4) return 0;
      const bytes = Buffer.from(data, "base64");
      const power = bytes[0] | (bytes[1] << 8);
      return power > 0 && power < 2000 ? power : 0;
    } catch (error) {
      console.error("Power parsing error:", error);
      return 0;
    }
  };

  // Parse battery data from Bluetooth characteristic
  const parseBatteryData = (data: any): number => {
    try {
      if (!data || data.length < 1) return 0;
      const bytes = Buffer.from(data, "base64");
      return bytes[0];
    } catch (error) {
      console.error("Battery parsing error:", error);
      return 0;
    }
  };

  // Format time duration from seconds to HH:MM:SS
  const formatTimeDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    } else {
      return `${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
  };

  // Format GPS coordinates
  const formatGPS = (lat: number, lng: number): string => {
    if (lat === 0 && lng === 0) return "No GPS";
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  };

  const closeDeviceModal = () => {
    setShowDeviceModal(false);
    if (isScanning) {
      stopScan();
    }
  };

  // Controls
  const onTogglePause = () => {
    setPaused((p) => !p);
  };

  const onRefresh = () => {
    if (isScanning) {
      stopScan();
      setTimeout(() => scanForDevices(), 100);
    } else {
      scanForDevices();
    }
  };

  const endTrackingAndSave = async () => {
    try {
      if (!athleteId) {
        Alert.alert("Select Athlete", "Please select an athlete before saving.");
        return;
      }
      const endedAt = new Date();
      const durationSeconds = sessionStartTime
        ? Math.max(0, Math.floor((Date.now() - sessionStartTime) / 1000))
        : liveData.timeDuration || 0;

      // Validate we have updated data from at least one sensor or time
      const hasAnyMetric =
        metricsAggRef.current.hrCount > 0 ||
        metricsAggRef.current.cadenceCount > 0 ||
        metricsAggRef.current.powerCount > 0 ||
        metricsAggRef.current.speedCount > 0 ||
        durationSeconds > 0;
      if (!hasAnyMetric) {
        Alert.alert(
          "No Data",
          "No live data was recorded yet. Please connect a sensor and try again."
        );
        return;
      }

      const hrAvg = metricsAggRef.current.hrCount > 0
        ? Math.round(metricsAggRef.current.hrSum / metricsAggRef.current.hrCount)
        : 0;
      const cadenceAvg = metricsAggRef.current.cadenceCount > 0
        ? Math.round(metricsAggRef.current.cadenceSum / metricsAggRef.current.cadenceCount)
        : 0;
      const powerAvg = metricsAggRef.current.powerCount > 0
        ? Math.round(metricsAggRef.current.powerSum / metricsAggRef.current.powerCount)
        : 0;
      const speedAvg = metricsAggRef.current.speedCount > 0
        ? parseFloat((metricsAggRef.current.speedSum / metricsAggRef.current.speedCount).toFixed(1))
        : 0;

      // Compute distance in kilometers from average speed (km/h) and duration (s)
      const distance = parseFloat(((speedAvg * (durationSeconds / 3600))).toFixed(2));

      const payload = {
        sessionId: Array.isArray(sessionId) ? sessionId[0] : sessionId || null,
        eventId: Array.isArray(eventId) ? eventId[0] : eventId || null,
        sessionTitle:
          (Array.isArray(sessionTitle) ? sessionTitle[0] : sessionTitle) ||
          "Live Tracking",
        athleteId: athleteId,
        metrics: {
          heartRate: hrAvg,
          cadence: cadenceAvg,
          power: powerAvg,
          speed: speedAvg,
          durationSeconds,
        },
        deviceCount: connectedDevices.length,
        startedAt: sessionStartTime ? new Date(sessionStartTime) : null,
        endedAt,
        createdAt: new Date(),
      } as any;

      // Save under the chosen athlete document
      const summariesRef = collection(
        DB,
        `authUsers/${athleteId}/liveSessionSummaries`
      );
      await addDoc(summariesRef, payload);

      // Save averaged metrics to liveData/{athleteId}
      // Note: Firebase field names are capitalized
      await setDocument(
        {
          id: athleteId,
          HR: hrAvg, // Firebase uses 'HR' field
          Cadence: cadenceAvg, // Firebase uses 'Cadence' (capital C)
          Power: powerAvg, // Firebase uses 'Power' (capital P)
          Speed: speedAvg, // Firebase uses 'Speed' (capital S)
          Distance: distance, // Firebase uses 'Distance' (capital D)
          Duration: durationSeconds, // Firebase uses 'Duration' (capital D)
        },
        "liveData"
      );

      Alert.alert("Summary Saved", "Live tracking summary has been saved.");

      // Cleanup
      await disconnectAllDevices();
      setPaused(false);
    } catch (e) {
      console.error("Failed to save summary:", e);
      Alert.alert(
        "Save Failed",
        "Could not save the summary. Please try again.",
        [{ text: "OK" }]
      );
    }
  };

  return (
    <View style={liveTrackingStyles.container}>
      {/* Header */}
      <LiveSessionHeader
        sessionTitle={Array.isArray(sessionTitle) ? sessionTitle[0] : sessionTitle || "Live Tracking"}
        trackingStatus={trackingStatus}
      />

      {/* Dropdown */}
      <View style={{ marginTop: 6, marginBottom: 16 }}>
        <AthleteSelect
          athletes={athletes}
          value={athleteId}
          onChange={setAthleteId}
          open={athleteOpen}
          setOpen={setAthleteOpen}
          placeholder={loadingAthletes ? "Loading athletes..." : "Select athlete"}
        />
      </View>

      <Text style={liveTrackingStyles.title}>
        {Array.isArray(sessionTitle) ? sessionTitle[0] : sessionTitle || "Live Tracking"}
      </Text>

      {connectedDevices.length > 0 ? (
        <View style={liveTrackingStyles.connectedContainer}>
          <View style={liveTrackingStyles.connectedHeader}>
            <Text style={liveTrackingStyles.connectedTitle}>
              Connected Devices ({connectedDevices.length})
            </Text>
            <View style={liveTrackingStyles.headerButtons}>
              <TouchableOpacity
                style={liveTrackingStyles.addButton}
                onPress={addMoreSensors}
              >
                <Text style={liveTrackingStyles.addButtonText}>
                  + Add Sensor
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={liveTrackingStyles.disconnectButton}
                onPress={disconnectAllDevices}
              >
                <Text style={liveTrackingStyles.disconnectButtonText}>
                  Disconnect All
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Simple connected devices list */}
          <View style={liveTrackingStyles.devicesList}>
            {connectedDevices.map((device) => (
              <View key={device.id} style={liveTrackingStyles.deviceItem}>
                <Text style={liveTrackingStyles.deviceName}>{device.name}</Text>
                <TouchableOpacity
                  style={liveTrackingStyles.disconnectBtn}
                  onPress={() => disconnectDevice(device)}
                >
                  <Text style={liveTrackingStyles.disconnectBtnText}>
                    Disconnect
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>

        </View>
      ) : (
        <View style={liveTrackingStyles.buttonContainer}>
          <TouchableOpacity
            style={[
              liveTrackingStyles.button,
              isScanning && liveTrackingStyles.scanningButton,
            ]}
            onPress={scanForDevices}
          >
            <Text style={liveTrackingStyles.buttonText}>
              {isScanning ? "Stop Scanning" : "Scan for Devices"}
            </Text>
          </TouchableOpacity>

          <Text style={liveTrackingStyles.emptyText}>
            {isScanning
              ? "Scanning for Bluetooth devices..."
              : 'No devices found. Tap "Scan for Devices" to start.'}
          </Text>
        </View>
      )}

      {/* Always-visible data grid */}
      <View style={liveTrackingStyles.dataGrid}>
        <View style={liveTrackingStyles.dataRow}>
          <View style={liveTrackingStyles.dataItem}>
            <Text style={liveTrackingStyles.dataLabel}>Heart Rate</Text>
            <Text style={liveTrackingStyles.dataValue}>
              {connectedDevices.length > 0 || athleteDataExists ? `${liveData.heartRate} bpm` : "--"}
            </Text>
          </View>
          <View style={liveTrackingStyles.dataItem}>
            <Text style={liveTrackingStyles.dataLabel}>Speed</Text>
            <Text style={liveTrackingStyles.dataValue}>
              {connectedDevices.length > 0 || athleteDataExists
                ? `${liveData.speed.toFixed(1)} km/h`
                : "--"}
            </Text>
          </View>
        </View>
        <View style={liveTrackingStyles.dataRow}>
          <View style={liveTrackingStyles.dataItem}>
            <Text style={liveTrackingStyles.dataLabel}>Power</Text>
            <Text style={liveTrackingStyles.dataValue}>
              {connectedDevices.length > 0 || athleteDataExists ? `${liveData.power} W` : "--"}
            </Text>
          </View>
          <View style={liveTrackingStyles.dataItem}>
            <Text style={liveTrackingStyles.dataLabel}>Cadence</Text>
            <Text style={liveTrackingStyles.dataValue}>
              {connectedDevices.length > 0 || athleteDataExists ? `${liveData.cadence} rpm` : "--"}
            </Text>
          </View>
        </View>
        <View style={liveTrackingStyles.dataRow}>
          <View style={liveTrackingStyles.dataItem}>
            <Text style={liveTrackingStyles.dataLabel}>Time</Text>
            <Text style={liveTrackingStyles.dataValue}>
              {connectedDevices.length > 0 || athleteDataExists
                ? formatTimeDuration(liveData.timeDuration)
                : "--"}
            </Text>
          </View>
          <View style={liveTrackingStyles.dataItem}>
            <Text style={liveTrackingStyles.dataLabel}>Devices</Text>
            <Text style={liveTrackingStyles.dataValue}>
              {connectedDevices.length}
            </Text>
          </View>
        </View>
      </View>

      {/* Footer: Pause/Refresh above Save Summary */}
      <View style={liveTrackingStyles.footerContainer}>
        <View style={[liveTrackingStyles.headerButtons, { marginTop: 0 }]}>
          <TouchableOpacity
            style={[
              liveTrackingStyles.addButton,
              { flex: 1, marginRight: 8, marginBottom: 8, backgroundColor: "#FFF9D0" },
            ]}
            onPress={onTogglePause}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
              <Text
                style={[liveTrackingStyles.addButtonText, { color: "#468189" }]}
              >
                {paused ? "Resume" : "Pause"}
              </Text>
              <Icon as={paused ? Play : Pause} size={18} color="#468189" />
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              liveTrackingStyles.addButton,
              { flex: 1, marginRight: 8, marginBottom: 8, backgroundColor: "#FFF9D0" },
            ]}
            onPress={onRefresh}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
              <Text
                style={[liveTrackingStyles.addButtonText, { color: "#468189" }]}
              >
                Refresh
              </Text>
              <Icon as={RefreshCw} size={18} color="#468189" />
            </View>
          </TouchableOpacity>
        </View>

        {/* Save Summary Button */}
        <TouchableOpacity
          style={[
            liveTrackingStyles.disconnectButton,
            { width: "100%", opacity: athleteId ? 1 : 0.6 },
          ]}
          disabled={!athleteId}
          onPress={endTrackingAndSave}
        >
          <Text style={liveTrackingStyles.disconnectButtonText}>
            End Tracking & Save Summary
          </Text>
        </TouchableOpacity>
      </View>

      {/* Device Selection Modal */}
      <Modal
        visible={showDeviceModal}
        animationType="slide"
        transparent={true}
        onRequestClose={closeDeviceModal}
      >
        <View style={liveTrackingStyles.modalOverlay}>
          <View style={liveTrackingStyles.modalContainer}>
            <View style={liveTrackingStyles.modalHeader}>
              <Text style={liveTrackingStyles.modalTitle}>
                Select Device to Connect
              </Text>
              <TouchableOpacity
                onPress={closeDeviceModal}
                style={liveTrackingStyles.closeButton}
              >
                <Text style={liveTrackingStyles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={liveTrackingStyles.modalContent}>
              <Text style={liveTrackingStyles.scanStatusText}>
                {isScanning
                  ? "Scanning for Bluetooth devices..."
                  : "Scan completed"}
              </Text>
              <Text style={liveTrackingStyles.deviceCountText}>
                Found {devices.length} device{devices.length !== 1 ? "s" : ""}
              </Text>

              {devices.length > 0 ? (
                <ScrollView style={liveTrackingStyles.modalDeviceList}>
                  {devices.map((device) => (
                    <TouchableOpacity
                      key={device.id}
                      style={liveTrackingStyles.modalDeviceItem}
                      onPress={() => connectToDevice(device)}
                    >
                      <View style={liveTrackingStyles.modalDeviceInfo}>
                        <Text style={liveTrackingStyles.modalDeviceName}>
                          {device.name || "Unknown Device"}
                        </Text>
                        <Text style={liveTrackingStyles.modalDeviceId}>
                          ID: {device.id}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={liveTrackingStyles.modalConnectButton}
                        onPress={() => connectToDevice(device)}
                      >
                        <Text style={liveTrackingStyles.modalConnectButtonText}>
                          Connect
                        </Text>
                      </TouchableOpacity>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              ) : (
                <Text style={liveTrackingStyles.noDevicesText}>
                  No devices found. Make sure your device is discoverable.
                </Text>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default Livetracking;
