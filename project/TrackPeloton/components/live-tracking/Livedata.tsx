import { getDocument, getDocuments, DB } from "@/firebase/firestoreFunctions";
import { FirebaseAthleteUser } from "@/types/authTypes";
import { Athlete } from "@/types/liveTrackingTypes";
import { Team } from "@/types/teamsTypes";
import React, { useEffect, useRef, useState } from "react";
import { Alert, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { collection, query, where, doc, onSnapshot } from "@react-native-firebase/firestore";
import AthleteSelect from "@/components/AthleteSelect";

/**
 * LiveData Component
 * Handles athlete selection and fetching live data from Firebase
 * 
 * Features:
 * - Athlete dropdown selection
 * - Real-time Firebase data fetching from liveData collection
 * - Auto-start session timer when athlete data is found
 * - 2-second interval logging
 * 
 * @author Harry Chu - 2025-11-15
 */

interface LiveDataState {
  heartRate: number;
  cadence: number;
  power: number;
  speed: number;
  timeDuration: number;
}

interface LiveDataProps {
  onAthleteSelect?: (athleteId: string | null) => void;
  onLiveDataUpdate?: (data: LiveDataState) => void;
  onAthleteDataExistsChange?: (exists: boolean) => void;
  sessionStartTime?: number | null;
  onSessionStart?: (startTime: number) => void;
}

const LiveData: React.FC<LiveDataProps> = ({
  onAthleteSelect,
  onLiveDataUpdate,
  onAthleteDataExistsChange,
  sessionStartTime,
  onSessionStart,
}) => {
  // Get session parameters from navigation
  const params = useLocalSearchParams();
  const sessionId = Array.isArray(params.sessionId) ? params.sessionId[0] : params.sessionId;
  const eventId = Array.isArray(params.eventId) ? params.eventId[0] : params.eventId;

  // Athlete data state
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [loadingAthletes, setLoadingAthletes] = useState(true);
  
  // Dropdown state for athlete selection
  const [athleteOpen, setAthleteOpen] = useState(false);
  const [athleteId, setAthleteId] = useState<string | null>(null);

  // Live data from Firebase
  const [liveData, setLiveData] = useState<LiveDataState>({
    heartRate: 0,
    cadence: 0,
    power: 0,
    speed: 0,
    timeDuration: 0,
  });

  // Track if athlete's document exists in Firebase (for 2-second logging)
  const [athleteDataExists, setAthleteDataExists] = useState(false);

  // Notify parent when athleteDataExists changes
  useEffect(() => {
    if (onAthleteDataExistsChange) {
      onAthleteDataExistsChange(athleteDataExists);
    }
  }, [athleteDataExists, onAthleteDataExistsChange]);

  // Ref to access current liveData in interval callbacks
  const liveDataRef = useRef(liveData);
  useEffect(() => {
    liveDataRef.current = liveData;
    // Notify parent component of data updates
    if (onLiveDataUpdate) {
      onLiveDataUpdate(liveData);
    }
  }, [liveData, onLiveDataUpdate]);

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

  // Handle athlete selection change
  useEffect(() => {
    if (onAthleteSelect) {
      onAthleteSelect(athleteId);
    }
  }, [athleteId, onAthleteSelect]);

  // ========== Read athlete's live data from Firebase ==========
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
              if (!sessionStartTime && onSessionStart) {
                console.log(`[ATHLETE LIVE DATA] Starting session timer for athlete tracking`);
                onSessionStart(Date.now());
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
            
            setLiveData({
              heartRate: 0,
              cadence: 0,
              power: 0,
              speed: 0,
              timeDuration: liveData.timeDuration, // Keep existing time
            });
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
  }, [athleteId, sessionStartTime, onSessionStart]);

  // ========== Log athlete live data every 2 seconds ==========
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

  return (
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
  );
};

export default LiveData;
export type { LiveDataState, LiveDataProps };

