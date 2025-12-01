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
import { Text } from '@/components/ui/text';
import WeeklyGoalUi from '@/components/weekly-goal/WeeklyGoalUi';
import { useWeeklyGoalLogic } from '@/components/weekly-goal/weeklyGoal';
import { useSession } from '@/context/authContext';
import { useTheme } from '@/context/themeContext';
import { DB, getDocuments } from '@/firebase/firestoreFunctions';
import { useUpcomingSessionsForTeams } from '@/hooks/useTeamSessions';
import { cn } from '@/lib/utils';
import { MOCK_GOOGLE_USER } from '@/mock/constants';
import { FirebaseTeamSessionDoc } from '@/types/dbTypes';
import { TeamSession } from '@/types/sessionTypes';
import { FontAwesome6 } from '@expo/vector-icons';
import { collection, query, where } from '@react-native-firebase/firestore';
import { GoogleSignin, User } from '@react-native-google-signin/google-signin';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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

export default function HomeScreen() {
  const [googleUserData] = useState<User | null>(() => {
    const user = GoogleSignin.getCurrentUser();
    return user ? user : (MOCK_GOOGLE_USER as User);
  });

  const { userData } = useSession();
  const USER_ID = userData?.id;

  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [teamIds, setTeamIds] = useState<string[]>([]);
  useEffect(() => {
    const fetchData = async () => {
      if (USER_ID) {
        try {
          const docs = await getDocuments(
            'teams',
            query<TeamSession>(
              collection(DB, 'teams'),
              where('memberIds', 'array-contains', USER_ID)
            )
          );
          setTeamIds(docs.map((d) => d.id));
        } catch (error) {
          console.error('[ATHLETE HOME] Error fetching team IDs:', error);
          setTeamIds([]);
        }
      }
    };
    fetchData();
  }, [USER_ID]);

  const { sessions } = useUpcomingSessionsForTeams({ teamIds });

  const cards = useMemo<SessionCardProps[]>(() => {
    return (sessions || []).map(mapFS);
  }, [sessions]);

  const [greeting] = useState<string>(getRandomGreeting('athlete'));
  const [filter, setFilter] = useState<'TODAY' | 'WEEK'>('WEEK');
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(t);
  }, []);

  const isInTrackingWindow = (start: Date, ref: Date) => {
    const diffMin = Math.abs(start.getTime() - ref.getTime()) / (60 * 1000);
    return diffMin <= 30;
  };

  const filteredCards = useMemo(() => {
    if (!cards?.length) return [];
    if (filter === 'TODAY') {
      return cards.filter((c) => c?.time?.startTime && isToday(new Date(c.time.startTime)));
    }
    return cards.filter((c) => c?.time?.startTime && isNext7Days(new Date(c.time.startTime)));
  }, [cards, filter]);

  const startTracking = (card: SessionCardProps) => {
    const eventId = card?.meta?.eventId;
    router.push({
      pathname: '/(app)/(app-coach)/performance',
      params: eventId ? { sessionId: eventId } : {},
    });
  };

  const openInCalendar = (card: SessionCardProps) => {
    const eventId = card?.meta?.eventId;
    if (!eventId) return;
    router.push({
      pathname: '/calendar',
      params: { focusEventId: eventId },
    });
  };

  const cardsForUI = useMemo(() => {
    return filteredCards.map((c) => {
      const start = c?.time?.startTime ? new Date(c.time.startTime) : null;
      const suffix = start
        ? ` • ${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
        : '';
      return {
        ...c,
        meta: 'meta' in c ? (c as { meta?: { eventId?: string } }).meta : undefined,
        teamName: 'teamName' in c ? (c as { teamName?: string }).teamName : undefined,
        teamColor: 'teamColor' in c ? (c as { teamColor?: string }).teamColor : undefined,
        cardTitle: `${c.cardTitle}${suffix}`,
        isTracking: start ? isInTrackingWindow(start, now) : false,
      };
    });
  }, [filteredCards, now]);

  // Weekly goal logic
  const weeklyGoalLogic = useWeeklyGoalLogic();

  return (
    <SafeAreaView className={cn('flex-1', isDark ? 'bg-black' : 'bg-white')}>
      <ScrollView
        className={cn('flex-1', isDark ? 'bg-black' : 'bg-white')}
        contentContainerClassName="p-4"
      >
        {/* Greeting */}
        <GreetingRow
          name={googleUserData?.user?.name || 'User'}
          greeting={greeting}
          isDark={isDark}
        />

        {/* Accordion Sections - only first expanded by default */}
        <Accordion type="multiple" defaultValue={['sessions']}>
          {/* Sessions */}
          <AccordionItem value="sessions">
            <AccordionTrigger>
              <Text
                className={cn('text-lg font-semibold', isDark ? 'text-gray-50' : 'text-gray-900')}
              >
                Upcoming Sessions ({filteredCards.length})
              </Text>
            </AccordionTrigger>
            <AccordionContent>
              <SessionFilters
                value={filter}
                onChange={setFilter}
                count={filteredCards.length}
                showTitle={false}
              />
              <View className="h-2.5" />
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
                <View className="flex-row items-center justify-center gap-2">
                  <Text className={cn('text-center', isDark ? 'text-gray-200' : 'text-gray-900')}>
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
            </AccordionContent>
          </AccordionItem>

          {/* Bluetooth */}
          <AccordionItem value="bluetooth">
            <AccordionTrigger>
              <Text
                className={cn('text-lg font-semibold', isDark ? 'text-gray-50' : 'text-gray-900')}
              >
                Bluetooth Data
              </Text>
            </AccordionTrigger>
            <AccordionContent>
              <TouchableOpacity
                onPress={() => router.push('/(app)/(app-athlete)/connectDevice')}
                className={cn(
                  'mb-4 flex-row items-center justify-center gap-2 rounded-lg p-4',
                  isDark ? 'bg-teal-600' : 'bg-blue-500'
                )}
              >
                <FontAwesome6 name="bluetooth" size={18} color="white" />
                <Text className="font-semibold text-white">Connect Your Device</Text>
              </TouchableOpacity>
            </AccordionContent>
          </AccordionItem>

          {/* Weekly Goals */}
          <AccordionItem value="weekly-goals">
            <AccordionTrigger>
              <Text
                className={cn('text-lg font-semibold', isDark ? 'text-gray-50' : 'text-gray-900')}
              >
                Weekly Goals
              </Text>
            </AccordionTrigger>
            <AccordionContent>
              <WeeklyGoalUi {...weeklyGoalLogic} isDark={isDark} />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </ScrollView>
    </SafeAreaView>
  );
}
