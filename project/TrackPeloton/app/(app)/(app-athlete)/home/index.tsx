/**
 * @fileoverview Athlete Home Dashboard - Main screen for athletes
 *
 * This is the primary landing screen for athlete users, displaying upcoming training sessions
 * across all teams they belong to. Uses the useUpcomingSessionsForTeams hook for efficient
 * multi-team session querying with automatic Firestore chunking.
 *
 * Features:
 * - Personalized greeting with user name and photo
 * - Upcoming training sessions (today/this week filter)
 * - Real-time session updates via Firestore listeners (useUpcomingSessionsForTeams)
 * - Multi-team support with automatic query chunking (handles 10+ teams)
 * - BLE device connection button
 * - Session tracking activation (within 30-minute window before session start)
 * - Calendar integration for session viewing
 * - Team-colored session cards with location and coach notes
 *
 * Data Sources:
 * - Firestore: teamSessions collection (real-time via useUpcomingSessionsForTeams)
 * - Firestore: teams collection (for athlete's team memberships)
 * - Google Sign-In: User profile data (name, photo)
 * - Auth Context: Firebase authenticated user
 *
 * Hook Usage:
 * - useSession(): Get authenticated user data and team memberships
 * - useUpcomingSessionsForTeams({ teamIds }): Real-time multi-team session query
 *   - Automatically chunks team IDs for Firestore 'in' query limit (10 items)
 *   - Provides loading state and error handling
 *   - Merges and deduplicates results from multiple listeners
 *
 * Navigation:
 * - Connect Device → /connectDevice (BLE sensor pairing)
 * - Start Tracking → /performance?sessionId={id} (only within 30-min window)
 * - View in Calendar → /calendar?focusEvent={id} (focus on specific session)
 *
 * State Flow:
 * 1. Fetch athlete's team IDs from Firestore (teams collection)
 * 2. Pass team IDs to useUpcomingSessionsForTeams hook
 * 3. Hook creates chunked listeners (max 10 teams per query)
 * 4. Real-time updates merge into single sessions array
 * 5. Map sessions to SessionCardProps for UI rendering
 * 6. Apply UI filters (Today/Week) client-side
 * 7. Enable tracking button based on 30-minute window
 *
 * Performance Notes:
 * - Efficient multi-team queries via automatic chunking
 * - Real-time updates only for relevant teams
 * - Client-side filtering for responsive UI
 * - Memoized card transformations to prevent re-renders
 *
 * TODO: Add empty state with coach invitation flow
 * TODO: Implement session attendance confirmation
 * TODO: Add pull-to-refresh for manual session updates
 * TODO: Cache team IDs to reduce Firestore reads
 *
 * @module app/(app)/(app-athlete)/home
 */

import styles from '@/_utils/css';
import { isNext7Days, isToday } from '@/_utils/dateHelpers';
import { getRandomGreeting } from '@/_utils/randomGreeting';
import GreetingRow from '@/components/GreetingRow';
import { SessionCardProps } from '@/components/SessionCard';
import { SessionCardMapperByDate } from '@/components/SessionCardMapper';
import SessionFilters from '@/components/SessionFilters';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordionAthlete';
import WeeklyGoalScreen from '@/components/weekly-goal/WeeklyGoalUi';
import { IS_TEST_LOGGING_ENABLED } from '@/constants/constants';
import { useSession } from '@/context/authContext';
import { useTheme } from '@/context/themeContext';
import { DB, getDocuments } from '@/firebase/firestoreFunctions';
import { useUpcomingSessionsForTeams } from '@/hooks/useTeamSessions';
import { MOCK_GOOGLE_USER } from '@/mock/constants';
import { FirebaseTeamSessionDoc } from '@/types/dbTypes';
import { TeamSession } from '@/types/sessionTypes';
import { FontAwesome6 } from '@expo/vector-icons';
import { collection, query, where } from '@react-native-firebase/firestore';
import { GoogleSignin, User } from '@react-native-google-signin/google-signin';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

/**
 * mapFS - Transforms Firestore document to SessionCardProps
 *
 * Maps raw Firestore data from useUpcomingSessionsForTeams hook to the UI component prop structure.
 * Handles missing fields with safe defaults and ensures proper type conversion.
 *
 * Key Transformations:
 * - Converts Firestore Timestamp to JavaScript Date objects
 * - Provides default values for optional fields (location, coachNote)
 * - Adds metadata (eventId) for navigation and tracking
 * - Sets athlete permission level (1) and initial tracking state (false)
 *
 * @param doc - Firestore document from teamSessions collection (via useUpcomingSessionsForTeams)
 * @returns SessionCardProps with metadata for UI rendering
 *
 * @example
 * const cards = sessions.map(mapFS);
 * // Returns array of SessionCardProps ready for SessionCardMapper component
 */

function mapFS(
  doc: FirebaseTeamSessionDoc
): SessionCardProps & { meta?: { eventId?: string }; teamName?: string } {
  try {
    const start = doc?.startAt?.toDate?.() as Date | undefined;
    const end = doc?.endAt?.toDate?.() as Date | undefined;

    return {
      cardTitle: doc?.title ?? 'TBD',
      time: {
        startTime: start && !isNaN(start.getTime()) ? start : new Date(),
        endTime: end && !isNaN(end.getTime()) ? end : new Date(),
      },
      location: doc?.location
        ? { locationName: String(doc.location), latitude: 0, longitude: 0 }
        : { locationName: '', latitude: 0, longitude: 0 },
      coachNote: doc?.coachNote ?? '',
      timeFormat: 24,
      permissionLevel: 1,
      isTracking: false,
      teamName: doc?.teamName ?? undefined,
      teamColor: doc?.teamColor ?? undefined,
      meta: { eventId: doc?.id ?? undefined },
      showActions: false,
    };
  } catch (error) {
    console.error('[mapFS] Error mapping session:', error, doc);
    return {
      cardTitle: 'Error Loading Session',
      time: { startTime: new Date(), endTime: new Date() },
      location: { locationName: '', latitude: 0, longitude: 0 },
      coachNote: '',
      timeFormat: 24,
      permissionLevel: 1,
      isTracking: false,
      showActions: false,
    };
  }
}

/**
 * HomeScreen - Athlete dashboard component
 *
 * Main dashboard screen for athletes showing upcoming training sessions with real-time updates.
 * Uses useUpcomingSessionsForTeams hook for multi-team session management.
 *
 * Features:
 * - Real-time session updates via Firestore (useUpcomingSessionsForTeams)
 * - Multi-team support (automatically queries all athlete's teams)
 * - Date-based filtering (Today/This Week)
 * - 30-minute tracking window activation
 * - Quick navigation to BLE device connection
 * - Session-based navigation to performance tracking
 *
 * State Management:
 * - googleUserData: Google Sign-In profile (name, photo)
 * - userData: Firebase authenticated user data
 * - teamIds: Array of team IDs the athlete belongs to
 * - sessions: Real-time sessions from useUpcomingSessionsForTeams
 * - cards: Mapped session data for UI components
 * - filter: UI filter state (TODAY or WEEK)
 * - now: Current time updated every minute for tracking window
 *
 * Hook Usage:
 * - useSession(): Gets authenticated user data
 * - useUpcomingSessionsForTeams({ teamIds }): Fetches real-time sessions for all athlete's teams
 *
 * Navigation:
 * - Connect Device → /connectDevice (BLE pairing)
 * - Start Tracking → /performance?sessionId={id} (within 30-min window)
 * - View in Calendar → /calendar?focusEvent={id}
 *
 * @returns {JSX.Element} Athlete home dashboard
 */
export default function HomeScreen() {
  console.log('[ATHLETE HOME] Component mounting...');

  /**
   * Current user profile from Google Sign-In
   * */
  const [googleUserData] = useState<User | null>(() => {
    const user = GoogleSignin.getCurrentUser();
    console.log(
      '[ATHLETE HOME] Google user data:',
      user ? 'User found' : 'No user'
    );
    return user ? user : (MOCK_GOOGLE_USER as User);
  });
  /**
   * Authentificated User Data
   */
  const { userData } = useSession();
  const USER_ID = userData?.id;
  console.log('[ATHLETE HOME] User ID:', USER_ID);

  // Dark Mode
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  console.log('[ATHLETE HOME] Theme:', theme);

  const [teamIds, setTeamIds] = useState<string[]>([]);
  useEffect(() => {
    console.log(
      '[ATHLETE HOME] useEffect teamIds triggered, USER_ID:',
      USER_ID
    );
    const fetchData = async () => {
      if (USER_ID) {
        try {
          console.log('[ATHLETE HOME] Fetching teams for user:', USER_ID);
          const ids = async () => {
            let docs = await getDocuments(
              'teams',
              query<TeamSession>(
                collection(DB, 'teams'),
                where('memberIds', 'array-contains', USER_ID)
              )
            );
            console.log('[ATHLETE HOME] Teams documents fetched:', docs.length);
            return docs.map((d) => d.id);
          };
          const teamIdList = await ids();
          console.log('[ATHLETE HOME] Fetched team IDs:', teamIdList);
          console.log('[ATHLETE HOME] UID:', USER_ID);
          setTeamIds(teamIdList);
        } catch (error) {
          console.error('[ATHLETE HOME] Error fetching team IDs:', error);
          setTeamIds([]);
        }
      } else {
        console.log('[ATHLETE HOME] No UID found, cannot fetch team IDs');
        setTeamIds([]);
      }
    };
    fetchData();
  }, [USER_ID]);

  const { sessions } = useUpcomingSessionsForTeams({ teamIds });
  console.log('[ATHLETE HOME] Sessions loaded:', sessions?.length || 0);

  const cards = useMemo<SessionCardProps[]>(() => {
    console.log(
      '[ATHLETE HOME] Mapping sessions to cards, count:',
      sessions?.length || 0
    );
    return (sessions || []).map(mapFS);
  }, [sessions]);
  console.log('[ATHLETE HOME] Cards created:', cards.length);

  /** Randomized greeting message (changes per session) */
  const [greeting] = useState<string>(getRandomGreeting('athlete'));
  if (IS_TEST_LOGGING_ENABLED) {
    console.log('[ATHLETE HOME] Greeting:', greeting);
  }

  /** UI filter: TODAY (today only) or WEEK (next 7 days) */
  const [filter, setFilter] = useState<'TODAY' | 'WEEK'>('WEEK');

  /** Current time for tracking window calculation (updates every minute) */
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(t);
  }, []);

  /**
   * isInTrackingWindow - Checks if session is within 30-minute activation window
   *
   * Sessions can only be tracked if they start within 30 minutes of current time
   * This prevents premature or late tracking starts
   *
   * @param start - Session start time
   * @param ref - Reference time (usually now)
   * @returns True if within 30-minute window
   */
  const isInTrackingWindow = (start: Date, ref: Date) => {
    const diffMin = Math.abs(start.getTime() - ref.getTime()) / (60 * 1000);
    return diffMin <= 30;
  };

  // UI filter (Today / This Week)
  const filteredCards = useMemo(() => {
    console.log(
      '[ATHLETE HOME] Filtering cards, filter:',
      filter,
      'total cards:',
      cards?.length
    );
    if (!cards?.length) {
      console.log('[ATHLETE HOME] No cards to filter');
      return [];
    }
    if (filter === 'TODAY') {
      const filtered = cards.filter(
        (c) => c?.time?.startTime && isToday(new Date(c.time.startTime))
      );
      console.log('[ATHLETE HOME] TODAY filter result:', filtered.length);
      return filtered;
    }
    // "WEEK"
    const filtered = cards.filter(
      (c) => c?.time?.startTime && isNext7Days(new Date(c.time.startTime))
    );
    console.log('[ATHLETE HOME] WEEK filter result:', filtered.length);
    return filtered;
  }, [cards, filter]);

  /**
   * startTracking - Navigates to performance screen for live tracking
   *
   * Called when athlete presses "Start Tracking" on a session card
   * Only enabled if session is within 30-minute window
   *
   * @param card - Session card with metadata
   */
  const startTracking = (card: SessionCardProps) => {
    const start = card?.time?.startTime ? new Date(card.time.startTime) : null;
    if (!start) return;
    const eventId = card?.meta?.eventId;
    // TODO: Route to athlete performance screen instead of coach
    router.push({
      pathname: '/(app)/(app-coach)/performance',
      params: eventId ? { sessionId: eventId } : {},
    });
  };

  /**
   * openInCalendar - Opens calendar screen focused on specific session
   *
   * Navigates to calendar tab with event pre-selected
   *
   * @param card - Session card with event ID
   */
  const openInCalendar = (card: SessionCardProps) => {
    const eventId = card?.meta?.eventId;
    if (!eventId) return;
    router.push({
      pathname: '/calendar',
      params: { focusEventId: eventId },
    });
  };

  /**
   * cardsForUI - Enhances filtered cards with display formatting
   *
   * Adds:
   * - Date suffix to title (e.g., "Morning Ride • Jan 15")
   * - isTracking flag based on time window
   * - Metadata for navigation
   *
   * Recalculates every minute as `now` updates
   */
  const cardsForUI = useMemo(() => {
    return filteredCards.map((c) => {
      const start = c?.time?.startTime ? new Date(c.time.startTime) : null;
      const suffix = start
        ? ` • ${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
        : '';
      return {
        ...c,
        meta:
          'meta' in c ? (c as { meta?: { eventId?: string } }).meta : undefined,
        teamName:
          'teamName' in c ? (c as { teamName?: string }).teamName : undefined,
        teamColor:
          'teamColor' in c
            ? (c as { teamColor?: string }).teamColor
            : undefined,
        cardTitle: `${c.cardTitle}${suffix}`,
        isTracking: start ? isInTrackingWindow(start, now) : false, // Enable tracking within 30 min
      };
    });
  }, [filteredCards, now]);

  /**
   * Render: Athlete home dashboard
   *
   * Layout:
   * 1. Greeting with user name
   * 2. BLE device connection button (navigate to pairing)
   * 3. Collapsible session list with filters
   *    - TODAY/WEEK toggle
   *    - Session cards grouped by date
   *    - Empty state if no sessions
   */
  console.log(
    '[ATHLETE HOME] Rendering, filteredCards:',
    filteredCards.length,
    'cardsForUI:',
    cardsForUI.length
  );

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: isDark ? '#000000' : '#ffffff' }}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        style={{ backgroundColor: isDark ? '#000000' : '#ffffff' }}
      >
        <View
          style={[
            styles.topContainer,
            { backgroundColor: isDark ? '#000000' : '#ffffff' },
          ]}
        >
          {/* Personalized greeting */}
          {(() => {
            console.log('[ATHLETE HOME] Rendering GreetingRow with:', {
              name: googleUserData?.user?.name,
              greeting,
              isDark,
            });
            return (
              <GreetingRow
                name={googleUserData?.user?.name || 'User'}
                greeting={greeting}
                isDark={isDark}
              />
            );
          })()}

          {/* Collapsible Sessions Section */}
          {(() => {
            console.log(
              '[ATHLETE HOME] Rendering Accordion, filteredCards:',
              filteredCards.length
            );
            return (
              <Accordion
                type="multiple"
                collapsable
                defaultValue={['sessionsFilters']}
              >
                <AccordionItem value="sessionsFilters">
                  <AccordionTrigger>
                    <Text
                      style={{ color: isDark ? '#f9fafb' : '#111827' }}
                      className="text-lg font-medium"
                    >
                      Upcoming Sessions ({String(filteredCards.length)})
                    </Text>
                  </AccordionTrigger>
                  <AccordionContent>
                    <View>
                      <SessionFilters
                        value={filter}
                        onChange={setFilter}
                        count={filteredCards.length}
                        showTitle={false}
                      />
                      <View style={{ height: 10 }} />
                      {cardsForUI.length > 0 ? (
                        <SessionCardMapperByDate
                          childrenProps={{
                            title: 'Upcoming Sessions',
                            sessionCards: cardsForUI.map((c) => ({
                              ...c,
                              showActions: false,
                            })),
                            onStartTracking: startTracking,
                            onOpenCalendar: openInCalendar,
                          }}
                        />
                      ) : (
                        /* Empty State - No sessions found */
                        <View className="flex flex-row items-center justify-center gap-2">
                          <Text
                            style={{ color: isDark ? '#e5e7eb' : '#111827' }}
                            className="text-md text-center"
                          >
                            {filter === 'TODAY'
                              ? 'No sessions for Today'
                              : 'No sessions in the next 7 days'}
                          </Text>
                          <FontAwesome6
                            name="beer-mug-empty"
                            size={14}
                            color={isDark ? '#e5e7eb' : '#111827'}
                          />
                        </View>
                      )}
                    </View>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="bluetoothButton">
                  <AccordionTrigger>
                    <Text
                      style={{ color: isDark ? '#f9fafb' : '#111827' }}
                      className="text-lg font-medium"
                    >
                      Bluetooth Data
                    </Text>
                  </AccordionTrigger>
                  <AccordionContent>
                    <TouchableOpacity
                      onPress={() =>
                        router.push('/(app)/(app-athlete)/connectDevice')
                      }
                    >
                      <View
                        className={`mb-4 flex-row items-center justify-center gap-2 rounded-lg p-4 ${
                          isDark ? 'bg-teal-600' : 'bg-blue-500'
                        }`}
                      >
                        <FontAwesome6
                          name="bluetooth"
                          size={18}
                          color="white"
                        />
                        <Text className="text-base font-semibold text-white">
                          Connect Your Device
                        </Text>
                      </View>
                    </TouchableOpacity>
                  </AccordionContent>
                </AccordionItem>

                {/* Weekly Goals Section */}
                <AccordionItem value="weeklyGoal">
                  <AccordionTrigger>
                    <Text
                      style={{ color: isDark ? '#f9fafb' : '#111827' }}
                      className="text-lg font-medium"
                    >
                      Weekly Goals
                    </Text>
                  </AccordionTrigger>
                  <AccordionContent>
                    {/* Weekly Goal Component */}
                    {(() => {
                      console.log(
                        '[ATHLETE HOME] About to render WeeklyGoalScreen'
                      );
                      try {
                        return (
                          <View
                            className={`rounded-xl p-3 ${
                              isDark ? 'bg-slate-900' : 'bg-white'
                            }`}
                          >
                            <WeeklyGoalScreen />
                          </View>
                        );
                      } catch (error) {
                        console.error(
                          '[ATHLETE HOME] Error rendering WeeklyGoalScreen:',
                          error
                        );
                        return (
                          <View className="p-4">
                            <Text
                              style={{ color: isDark ? '#e5e7eb' : '#111827' }}
                            >
                              Failed to load weekly goals
                            </Text>
                          </View>
                        );
                      }
                    })()}
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            );
          })()}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
