# TrackPeloton React Hooks Documentation

This directory contains custom React hooks for managing various features in the TrackPeloton app, including Bluetooth connectivity, sensor monitoring, session timing, data persistence, theming, and calendar management.

## Table of Contents

- [Overview](#overview)
- [Hooks by Category](#hooks-by-category)
- [Live Tracking Hooks](#live-tracking-hooks)
  - [useBluetooth](#usebluetooth)
  - [useDeviceMonitoring](#usedevicemonitoring)
  - [useSessionTimer](#usesessiontimer)
- [Data Management Hooks](#data-management-hooks)
  - [useAthleteCalendar](#useathletecalendar)
  - [useTeamSessions](#useteamsessions)
    - [useTeamSessionsFeed](#useteamsessionsfeed)
    - [useUpcomingSessionsForTeams](#upcominc-sessions-for-teams)
    - [useFocusDateBySessionId](#usefocusdatebysessionid)
  - [useStorageState](#usestoragestate)
- [UI & Theme Hooks](#ui--theme-hooks)
  - [useThemeColor](#usethemecolor)
  - [useColorScheme](#usecolorscheme)
- [Complete Integration Examples](#complete-integration-examples)
  - [Example 1: Live Tracking Screen](#example-1-live-tracking-screen)
  - [Example 2: Athlete Calendar Dashboard](#example-2-athlete-calendar-dashboard)
  - [Example 3: Coach Team Management](#example-3-coach-team-management-with-session-filtering)
  - [Example 4: Multi-Team Athlete Dashboard](#example-4-multi-team-athlete-dashboard)
  - [Example 5: Persistent Auth Flow](#example-5-persistent-auth-flow)
- [Best Practices](#best-practices)
- [Troubleshooting](#troubleshooting)

## Overview

The TrackPeloton app uses a collection of specialized React hooks to provide modular, reusable functionality across the application:

### Live Tracking Hooks

1. **`useBluetooth`** - BLE device scanning, connection management, and permissions
2. **`useDeviceMonitoring`** - Real-time sensor data monitoring (heart rate, power, speed, cadence)
3. **`useSessionTimer`** - Session duration tracking with start/stop/reset

### Data Management Hooks

4. **`useAthleteCalendar`** - Firestore-based training session calendar with real-time sync (athlete-focused)
5. **`useTeamSessionsFeed`** - Real-time filtered session feed with advanced querying (coach-focused)
6. **`useUpcomingSessionsForTeams`** - Multi-team upcoming sessions with automatic chunking
7. **`useFocusDateBySessionId`** - Calendar navigation from session ID
8. **`useStorageState`** - Secure cross-platform persistent storage
9. **`useAthleteCalendar`** - Firestore-based training session calendar with real-time sync (athlete-focused)
10. **`useTeamSessionsFeed`** - Real-time filtered session feed with advanced querying (coach-focused)
11. **`useUpcomingSessionsForTeams`** - Multi-team upcoming sessions with automatic chunking
12. **`useFocusDateBySessionId`** - Calendar navigation from session ID
13. **`useStorageState`** - Secure cross-platform persistent storage

### UI & Theme Hooks

9. **`useThemeColor`** - Theme-aware color selection
10. **`useColorScheme`** - Device color scheme detection
11. **`useThemeColor`** - Theme-aware color selection
12. **`useColorScheme`** - Device color scheme detection

Most hooks include comprehensive error logging (Sentry) for production debugging.

## Quick Reference

| Hook                          | Purpose                          | Returns                                                               | Use Case                              |
| ----------------------------- | -------------------------------- | --------------------------------------------------------------------- | ------------------------------------- |
| `useBluetooth`                | BLE device scanning & connection | `{ devices, connectedDevices, scanForDevices, connectToDevice, ... }` | Live tracking sensor connections      |
| `useDeviceMonitoring`         | Real-time sensor data            | `{ liveData, startDeviceMonitoring, resetLiveData }`                  | Monitor HR, power, speed, cadence     |
| `useSessionTimer`             | Session time tracking            | `{ elapsedTime, startSession, stopSession, isSessionActive }`         | Track workout duration                |
| `useAthleteCalendar`          | Multi-team athlete calendar      | `SessionItem[]`                                                       | Athlete viewing their schedule        |
| `useTeamSessionsFeed`         | Filtered session feed            | `{ sessions, loading, error }`                                        | Coach managing team sessions          |
| `useUpcomingSessionsForTeams` | Multi-team upcoming sessions     | `{ sessions, loading, error }`                                        | Athlete dashboard with multiple teams |
| `useFocusDateBySessionId`     | Calendar date from session ID    | Callback with `"YYYY-MM-DD"`                                          | Deep linking to session dates         |
| `useStorageState`             | Secure persistent storage        | `[[isLoading, value], setValue]`                                      | Auth tokens, user preferences         |
| `useThemeColor`               | Theme-aware colors               | `string` (color value)                                                | Dynamic light/dark mode colors        |
| `useColorScheme`              | Detect color scheme              | `"light" \| "dark" \| null`                                           | Check current theme                   |

---

## Hooks

### useBluetooth

**Purpose**: Manage Bluetooth device discovery and connections

**Key Features**:

- Automatic Android permission handling (API 31+ and below)
- Device scanning with automatic duplicate filtering
- Connection management for multiple devices
- Automatic cleanup on unmount
- Sentry integration for error tracking

**Returns**:

```typescript
{
  bleManagerRef: React.MutableRefObject<BleManager>,
  devices: Array<any>,              // Discovered devices
  connectedDevices: Array<any>,     // Connected devices
  isScanning: boolean,
  permissionsGranted: boolean,
  scanForDevices: () => void,
  stopScan: () => void,
  connectToDevice: (device: any) => Promise<boolean>,
  disconnectDevice: (device: any) => Promise<void>,
  disconnectAllDevices: () => Promise<void>
}
```

**Basic Usage**:

```typescript
import { useBluetooth } from '@/hooks/useBluetooth';

function MyComponent() {
  const {
    devices,
    connectedDevices,
    isScanning,
    scanForDevices,
    connectToDevice,
    disconnectAllDevices
  } = useBluetooth();

  return (
    <View>
      <Button
        onPress={scanForDevices}
        title={isScanning ? 'Stop Scan' : 'Scan for Devices'}
      />
      {devices.map(device => (
        <Button
          key={device.id}
          onPress={() => connectToDevice(device)}
          title={device.name}
        />
      ))}
    </View>
  );
}
```

---

### useDeviceMonitoring

**Purpose**: Monitor BLE sensor data in real-time

**Key Features**:

- Automatic service and characteristic discovery
- Supports heart rate, power, speed/cadence sensors
- Real-time data parsing and state updates
- Alert when no data received after 10 seconds
- Sentry breadcrumbs for all sensor updates

**Supported Sensors**:

- Heart Rate Monitors (Service UUID: 0000180D)
- Cycling Speed & Cadence (Service UUID: 00001816)
- Power Meters (Service UUID: 00001818)

**Returns**:

```typescript
{
  liveData: {
    heartRate: number,      // BPM
    cadence: number,        // RPM
    power: number,          // Watts
    speed: number,          // km/h
    timeDuration: number    // seconds
  },
  startDeviceMonitoring: (device: any, connectedDevices: any[]) => Promise<void>,
  resetLiveData: () => void,
  updateTimeDuration: (duration: number) => void
}
```

**Basic Usage**:

```typescript
import { useDeviceMonitoring } from '@/hooks/useDeviceMonitoring';

function LiveMetrics() {
  const { liveData, startDeviceMonitoring, resetLiveData } = useDeviceMonitoring();

  const handleConnect = async (device, connectedDevices) => {
    await startDeviceMonitoring(device, connectedDevices);
  };

  return (
    <View>
      <Text>Heart Rate: {liveData.heartRate} bpm</Text>
      <Text>Power: {liveData.power} W</Text>
      <Text>Speed: {liveData.speed.toFixed(1)} km/h</Text>
      <Text>Cadence: {liveData.cadence} rpm</Text>
      <Button onPress={resetLiveData} title="Reset" />
    </View>
  );
}
```

---

### useSessionTimer

**Purpose**: Track training session duration

**Key Features**:

- Automatic updates every second
- Millisecond-precision start time
- No drift accumulation (recalculated each update)
- Start, stop, and reset functionality
- Automatic cleanup

**Returns**:

```typescript
{
  sessionStartTime: number | null,  // Timestamp in ms
  elapsedTime: number,              // Seconds elapsed
  startSession: () => void,
  stopSession: () => void,
  resetSession: () => void,
  isSessionActive: boolean
}
```

**Basic Usage**:

```typescript
import { useSessionTimer } from '@/hooks/useSessionTimer';
import { formatTimeDuration } from '@/_utils/bleDataParsers';

function SessionTimer() {
  const {
    elapsedTime,
    startSession,
    stopSession,
    isSessionActive
  } = useSessionTimer();

  return (
    <View>
      <Text>{formatTimeDuration(elapsedTime)}</Text>
      {!isSessionActive ? (
        <Button onPress={startSession} title="Start" />
      ) : (
        <Button onPress={stopSession} title="Stop" />
      )}
    </View>
  );
}
```

---

## Data Management Hooks

### useAthleteCalendar

**Purpose**: Fetch and manage training sessions from Firestore with real-time updates

**Key Features**:

- Real-time Firestore synchronization via onSnapshot
- Handles Firestore's 10-item "in" query limitation automatically
- Splits team IDs into chunks for optimal querying
- Automatic cleanup of listeners
- Date range filtering
- Sorted results by start date

**Parameters**:

```typescript
{
  teamIds: string[],  // Array of team IDs to fetch sessions for
  from: Date,         // Start date (inclusive)
  to: Date           // End date (inclusive)
}
```

**Returns**:

```typescript
SessionItem[] // Array of session objects
```

**Session Object Structure**:

```typescript
{
  id: string;
  teamId: string;
  title: string;
  startAt: Date;
  endAt: Date;
  location?: string;
  coachNote?: string;
}
```

**Basic Usage**:

```typescript
import { useAthleteCalendar } from '@/hooks/useAthleteCalendar';

function MonthlySchedule() {
  const teamIds = ['team1', 'team2', 'team3'];
  const from = new Date('2025-10-01');
  const to = new Date('2025-10-31');

  const sessions = useAthleteCalendar({ teamIds, from, to });

  return (
    <View>
      <Text>Sessions this month: {sessions.length}</Text>
      {sessions.map(session => (
        <View key={session.id}>
          <Text>{session.title}</Text>
          <Text>{session.startAt.toLocaleString()}</Text>
          <Text>Location: {session.location || 'TBD'}</Text>
        </View>
      ))}
    </View>
  );
}
```

**Advanced Usage - Current Week**:

```typescript
function WeeklyCalendar() {
  const [selectedTeams, setSelectedTeams] = useState(['team1', 'team2']);

  const getWeekRange = () => {
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    return { from: startOfWeek, to: endOfWeek };
  };

  const { from, to } = getWeekRange();
  const sessions = useAthleteCalendar({ teamIds: selectedTeams, from, to });

  return (
    <View>
      <Text>This Week: {sessions.length} sessions</Text>
      {sessions.map(s => (
        <SessionCard key={s.id} session={s} />
      ))}
    </View>
  );
}
```

**Important Notes**:

- Firestore limits "in" queries to 10 items - this hook handles chunking automatically
- Each chunk creates a separate listener (10 teams = 1 listener, 25 teams = 3 listeners)
- Listeners are cleaned up automatically on unmount
- Empty `teamIds` array returns empty results
- Real-time updates trigger automatic re-renders

---

### useTeamSessions

**Purpose**: Advanced Firestore hooks for managing team training sessions with real-time updates

This module provides three specialized hooks for different use cases:

1. **`useTeamSessionsFeed`** - Filtered session feed with flexible queries
2. **`useUpcomingSessionsForTeams`** - Multi-team upcoming sessions
3. **`useFocusDateBySessionId`** - Calendar navigation helper

#### useTeamSessionsFeed

**Purpose**: Real-time filtered session feed with advanced filtering capabilities

**Key Features**:

- Filter by team ID, creator, and date range
- Real-time Firestore listener with automatic updates
- Flexible query building (combine any filters)
- Automatically ordered by startAt (ascending)
- Loading and error states included

**Parameters**:

```typescript
{
  teamId?: string | null,        // Filter by specific team
  createdBy?: string | null,     // Filter by creator user ID
  dateFrom?: Date | null,        // Sessions starting on/after (inclusive)
  dateTo?: Date | null          // Sessions starting on/before (inclusive)
}
```

**Returns**:

```typescript
{
  sessions: Array<SessionDocument>,  // Filtered sessions
  loading: boolean,                  // True during initial load
  error: unknown                     // Error object if query fails
}
```

**Session Document Structure**:

```typescript
{
  id: string;
  teamId: string;
  teamName: string;
  title: string;
  startAt: Timestamp;
  endAt: Timestamp;
  createdBy: string;
  location?: string;
  coachNote?: string;
}
```

**Basic Usage**:

```typescript
import { useTeamSessionsFeed } from '@/hooks/useTeamSessions';

function CoachSessionList() {
  const { sessions, loading, error } = useTeamSessionsFeed({
    teamId: 'team123',
    dateFrom: new Date(2025, 9, 1),
    dateTo: new Date(2025, 9, 31),
  });

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage error={error} />;

  return (
    <FlatList
      data={sessions}
      renderItem={({ item }) => (
        <View>
          <Text>{item.title}</Text>
          <Text>{item.startAt.toDate().toLocaleString()}</Text>
          <Text>Location: {item.location || 'TBD'}</Text>
        </View>
      )}
      keyExtractor={(item) => item.id}
    />
  );
}
```

**Advanced Filtering**:

```typescript
// Get all sessions created by specific coach
const { sessions } = useTeamSessionsFeed({
  createdBy: currentUserId,
  dateFrom: new Date(), // From today onwards
});

// Get team sessions for October only
const { sessions } = useTeamSessionsFeed({
  teamId: selectedTeam,
  dateFrom: new Date(2025, 9, 1),
  dateTo: new Date(2025, 9, 31),
});

// All sessions (no filters)
const { sessions } = useTeamSessionsFeed({});
```

---

#### useUpcomingSessionsForTeams

**Purpose**: Query upcoming sessions across multiple teams with intelligent chunking

**Key Features**:

- Handles 10+ teams automatically (Firestore "in" query limit = 10)
- Chunks team IDs into groups of 10
- Merges and deduplicates results from multiple listeners
- Real-time updates from all teams
- Chronologically sorted (earliest first)
- Defaults to today onwards if no dateFrom provided

**Parameters**:

```typescript
{
  teamIds: string[],           // Array of team IDs (can be >10)
  dateFrom?: Date | null,      // Start date (defaults to today 00:00:00)
  dateTo?: Date | null         // Optional end date
}
```

**Returns**:

```typescript
{
  sessions: Array<SessionDocument>,  // All sessions from all teams
  loading: boolean,                  // True until all chunks load
  error: unknown                     // Error if any listener fails
}
```

**Basic Usage**:

```typescript
import { useUpcomingSessionsForTeams } from '@/hooks/useTeamSessions';

function AthleteDashboard({ athleteTeams }: { athleteTeams: string[] }) {
  const { sessions, loading } = useUpcomingSessionsForTeams({
    teamIds: athleteTeams,
    dateFrom: new Date(), // Today onwards
  });

  if (loading) return <Spinner />;

  return (
    <View>
      <Text>My Upcoming Sessions: {sessions.length}</Text>
      {sessions.map((session) => (
        <SessionCard key={session.id} session={session} />
      ))}
    </View>
  );
}
```

**Handling Many Teams**:

```typescript
// Handles 25 teams automatically (creates 3 chunks: 10 + 10 + 5)
const { sessions, loading } = useUpcomingSessionsForTeams({
  teamIds: allUserTeams, // Array of 25+ team IDs
  dateFrom: new Date(),
  dateTo: addDays(new Date(), 30), // Next 30 days
});

// The hook automatically:
// 1. Splits teamIds into chunks of 10
// 2. Creates separate Firestore listeners for each chunk
// 3. Merges all results into single array
// 4. Deduplicates by session ID
// 5. Sorts chronologically
```

**Performance Notes**:

- 10 teams = 1 Firestore listener
- 25 teams = 3 Firestore listeners
- 50 teams = 5 Firestore listeners
- All listeners run in parallel
- Results merged client-side (fast)
- Extensive logging for debugging (check console)

---

#### useFocusDateBySessionId

**Purpose**: Resolve calendar date from session ID for navigation/deep linking

**Key Features**:

- Fetches session by ID and extracts start date
- Returns date in "YYYY-MM-DD" format (ISO 8601)
- One-time fetch (not a real-time listener)
- Handles unmount gracefully (cancels fetch)
- Useful for calendar navigation and deep linking

**Parameters**:

```typescript
focusEventId: string | null;           // Session ID to resolve
onResolve: (ymd: string) => void;      // Callback with "YYYY-MM-DD" date
```

**Returns**: None (uses callback pattern)

**Basic Usage**:

```typescript
import { useFocusDateBySessionId } from '@/hooks/useTeamSessions';

function SessionDetailScreen({ sessionId }) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useFocusDateBySessionId(sessionId, (dateString) => {
    console.log(`Session is on ${dateString}`);
    setSelectedDate(dateString);
  });

  return (
    <View>
      <Text>Session Date: {selectedDate}</Text>
    </View>
  );
}
```

**Calendar Navigation Integration**:

```typescript
function CalendarScreen() {
  const calendarRef = useRef<CalendarRef>(null);

  useFocusDateBySessionId(focusEventId, async (ymd) => {
    // Set selected date
    setSelectedDate(ymd);
    setHasSelection(true);

    // Refresh calendar views
    await refreshDayList(ymd);
    await refreshMonthDots(ymd, ymd, true);

    // Scroll calendar to date
    calendarRef.current?.scrollTo({ date: ymd, animated: true });
  });

  return <Calendar ref={calendarRef} />;
}
```

**Deep Linking Example**:

```typescript
function CalendarWithDeepLink() {
  const { sessionId } = useLocalSearchParams(); // From URL params

  useFocusDateBySessionId(sessionId, (dateString) => {
    // Navigate to the day view for this session
    navigation.navigate('DayView', {
      date: dateString,
      highlightSessionId: sessionId,
    });
  });

  return <CalendarView />;
}
```

**Use Cases**:

- Navigate to session date from notification
- Jump to session from search results
- Deep link to specific training session
- Focus calendar on event when clicking from list
- Pre-select date when opening calendar from link

---

#### Comparison: useAthleteCalendar vs useTeamSessionsFeed

| Feature                  | useAthleteCalendar             | useTeamSessionsFeed          |
| ------------------------ | ------------------------------ | ---------------------------- |
| **Use Case**             | Athlete viewing their schedule | Coach managing team sessions |
| **Multi-team**           | ✅ Yes (automatic chunking)    | ❌ No (single team filter)   |
| **Date Filtering**       | ✅ Required (from/to)          | ✅ Optional (from/to)        |
| **Creator Filter**       | ❌ No                          | ✅ Yes (filter by coach)     |
| **Loading State**        | ❌ No (just returns array)     | ✅ Yes (loading + error)     |
| **Auto-chunk >10 teams** | ✅ Yes                         | ❌ N/A (single team)         |
| **Best For**             | Multi-team athlete dashboards  | Single-team coach management |

**When to Use Each**:

```typescript
// Use useAthleteCalendar for:
// - Athletes viewing their schedule across multiple teams
// - Calendar views showing sessions from all athlete's teams
const sessions = useAthleteCalendar({
  teamIds: ['team1', 'team2', 'team3'],
  from: startOfMonth,
  to: endOfMonth,
});

// Use useTeamSessionsFeed for:
// - Coaches managing a specific team's sessions
// - Filtering sessions by creator
// - Need loading/error states
const { sessions, loading } = useTeamSessionsFeed({
  teamId: 'team1',
  createdBy: coachId,
  dateFrom: new Date(),
});

// Use useUpcomingSessionsForTeams for:
// - Multi-team upcoming sessions (like athlete dashboard)
// - Need loading/error states
// - Automatic chunking with detailed logging
const { sessions, loading } = useUpcomingSessionsForTeams({
  teamIds: athleteTeamIds,
  dateFrom: new Date(),
});
```

---

### useTeamSessions

**Purpose**: Advanced Firestore hooks for managing team training sessions with real-time updates

This module provides three specialized hooks for different use cases:

1. **`useTeamSessionsFeed`** - Filtered session feed with flexible queries
2. **`useUpcomingSessionsForTeams`** - Multi-team upcoming sessions
3. **`useFocusDateBySessionId`** - Calendar navigation helper

#### useTeamSessionsFeed

**Purpose**: Real-time filtered session feed with advanced filtering capabilities

**Key Features**:

- Filter by team ID, creator, and date range
- Real-time Firestore listener with automatic updates
- Flexible query building (combine any filters)
- Automatically ordered by startAt (ascending)
- Loading and error states included

**Parameters**:

```typescript
{
  teamId?: string | null,        // Filter by specific team
  createdBy?: string | null,     // Filter by creator user ID
  dateFrom?: Date | null,        // Sessions starting on/after (inclusive)
  dateTo?: Date | null          // Sessions starting on/before (inclusive)
}
```

**Returns**:

```typescript
{
  sessions: Array<SessionDocument>,  // Filtered sessions
  loading: boolean,                  // True during initial load
  error: unknown                     // Error object if query fails
}
```

**Session Document Structure**:

```typescript
{
  id: string;
  teamId: string;
  teamName: string;
  title: string;
  startAt: Timestamp;
  endAt: Timestamp;
  createdBy: string;
  location?: string;
  coachNote?: string;
}
```

**Basic Usage**:

```typescript
import { useTeamSessionsFeed } from '@/hooks/useTeamSessions';

function CoachSessionList() {
  const { sessions, loading, error } = useTeamSessionsFeed({
    teamId: 'team123',
    dateFrom: new Date(2025, 9, 1),
    dateTo: new Date(2025, 9, 31),
  });

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage error={error} />;

  return (
    <FlatList
      data={sessions}
      renderItem={({ item }) => (
        <View>
          <Text>{item.title}</Text>
          <Text>{item.startAt.toDate().toLocaleString()}</Text>
          <Text>Location: {item.location || 'TBD'}</Text>
        </View>
      )}
      keyExtractor={(item) => item.id}
    />
  );
}
```

**Advanced Filtering**:

```typescript
// Get all sessions created by specific coach
const { sessions } = useTeamSessionsFeed({
  createdBy: currentUserId,
  dateFrom: new Date(), // From today onwards
});

// Get team sessions for October only
const { sessions } = useTeamSessionsFeed({
  teamId: selectedTeam,
  dateFrom: new Date(2025, 9, 1),
  dateTo: new Date(2025, 9, 31),
});

// All sessions (no filters)
const { sessions } = useTeamSessionsFeed({});
```

---

#### useUpcomingSessionsForTeams

**Purpose**: Query upcoming sessions across multiple teams with intelligent chunking

**Key Features**:

- Handles 10+ teams automatically (Firestore "in" query limit = 10)
- Chunks team IDs into groups of 10
- Merges and deduplicates results from multiple listeners
- Real-time updates from all teams
- Chronologically sorted (earliest first)
- Defaults to today onwards if no dateFrom provided

**Parameters**:

```typescript
{
  teamIds: string[],           // Array of team IDs (can be >10)
  dateFrom?: Date | null,      // Start date (defaults to today 00:00:00)
  dateTo?: Date | null         // Optional end date
}
```

**Returns**:

```typescript
{
  sessions: Array<SessionDocument>,  // All sessions from all teams
  loading: boolean,                  // True until all chunks load
  error: unknown                     // Error if any listener fails
}
```

**Basic Usage**:

```typescript
import { useUpcomingSessionsForTeams } from '@/hooks/useTeamSessions';

function AthleteDashboard({ athleteTeams }: { athleteTeams: string[] }) {
  const { sessions, loading } = useUpcomingSessionsForTeams({
    teamIds: athleteTeams,
    dateFrom: new Date(), // Today onwards
  });

  if (loading) return <Spinner />;

  return (
    <View>
      <Text>My Upcoming Sessions: {sessions.length}</Text>
      {sessions.map((session) => (
        <SessionCard key={session.id} session={session} />
      ))}
    </View>
  );
}
```

**Handling Many Teams**:

```typescript
// Handles 25 teams automatically (creates 3 chunks: 10 + 10 + 5)
const { sessions, loading } = useUpcomingSessionsForTeams({
  teamIds: allUserTeams, // Array of 25+ team IDs
  dateFrom: new Date(),
  dateTo: addDays(new Date(), 30), // Next 30 days
});

// The hook automatically:
// 1. Splits teamIds into chunks of 10
// 2. Creates separate Firestore listeners for each chunk
// 3. Merges all results into single array
// 4. Deduplicates by session ID
// 5. Sorts chronologically
```

**Performance Notes**:

- 10 teams = 1 Firestore listener
- 25 teams = 3 Firestore listeners
- 50 teams = 5 Firestore listeners
- All listeners run in parallel
- Results merged client-side (fast)
- Extensive logging for debugging (check console)

---

#### useFocusDateBySessionId

**Purpose**: Resolve calendar date from session ID for navigation/deep linking

**Key Features**:

- Fetches session by ID and extracts start date
- Returns date in "YYYY-MM-DD" format (ISO 8601)
- One-time fetch (not a real-time listener)
- Handles unmount gracefully (cancels fetch)
- Useful for calendar navigation and deep linking

**Parameters**:

```typescript
focusEventId: string | null;           // Session ID to resolve
onResolve: (ymd: string) => void;      // Callback with "YYYY-MM-DD" date
```

**Returns**: None (uses callback pattern)

**Basic Usage**:

```typescript
import { useFocusDateBySessionId } from '@/hooks/useTeamSessions';

function SessionDetailScreen({ sessionId }) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useFocusDateBySessionId(sessionId, (dateString) => {
    console.log(`Session is on ${dateString}`);
    setSelectedDate(dateString);
  });

  return (
    <View>
      <Text>Session Date: {selectedDate}</Text>
    </View>
  );
}
```

**Calendar Navigation Integration**:

```typescript
function CalendarScreen() {
  const calendarRef = useRef<CalendarRef>(null);

  useFocusDateBySessionId(focusEventId, async (ymd) => {
    // Set selected date
    setSelectedDate(ymd);
    setHasSelection(true);

    // Refresh calendar views
    await refreshDayList(ymd);
    await refreshMonthDots(ymd, ymd, true);

    // Scroll calendar to date
    calendarRef.current?.scrollTo({ date: ymd, animated: true });
  });

  return <Calendar ref={calendarRef} />;
}
```

**Deep Linking Example**:

```typescript
function CalendarWithDeepLink() {
  const { sessionId } = useLocalSearchParams(); // From URL params

  useFocusDateBySessionId(sessionId, (dateString) => {
    // Navigate to the day view for this session
    navigation.navigate('DayView', {
      date: dateString,
      highlightSessionId: sessionId,
    });
  });

  return <CalendarView />;
}
```

**Use Cases**:

- Navigate to session date from notification
- Jump to session from search results
- Deep link to specific training session
- Focus calendar on event when clicking from list
- Pre-select date when opening calendar from link

---

#### Comparison: useAthleteCalendar vs useTeamSessionsFeed

| Feature                  | useAthleteCalendar             | useTeamSessionsFeed          |
| ------------------------ | ------------------------------ | ---------------------------- |
| **Use Case**             | Athlete viewing their schedule | Coach managing team sessions |
| **Multi-team**           | ✅ Yes (automatic chunking)    | ❌ No (single team filter)   |
| **Date Filtering**       | ✅ Required (from/to)          | ✅ Optional (from/to)        |
| **Creator Filter**       | ❌ No                          | ✅ Yes (filter by coach)     |
| **Loading State**        | ❌ No (just returns array)     | ✅ Yes (loading + error)     |
| **Auto-chunk >10 teams** | ✅ Yes                         | ❌ N/A (single team)         |
| **Best For**             | Multi-team athlete dashboards  | Single-team coach management |

**When to Use Each**:

```typescript
// Use useAthleteCalendar for:
// - Athletes viewing their schedule across multiple teams
// - Calendar views showing sessions from all athlete's teams
const sessions = useAthleteCalendar({
  teamIds: ['team1', 'team2', 'team3'],
  from: startOfMonth,
  to: endOfMonth,
});

// Use useTeamSessionsFeed for:
// - Coaches managing a specific team's sessions
// - Filtering sessions by creator
// - Need loading/error states
const { sessions, loading } = useTeamSessionsFeed({
  teamId: 'team1',
  createdBy: coachId,
  dateFrom: new Date(),
});

// Use useUpcomingSessionsForTeams for:
// - Multi-team upcoming sessions (like athlete dashboard)
// - Need loading/error states
// - Automatic chunking with detailed logging
const { sessions, loading } = useUpcomingSessionsForTeams({
  teamIds: athleteTeamIds,
  dateFrom: new Date(),
});
```

---

### useStorageState

**Purpose**: Secure cross-platform persistent storage

**Key Features**:

- Native: Uses Expo SecureStore (encrypted)
- Web: Uses localStorage (browser storage)
- Async loading with loading state
- Automatic platform detection
- Type-safe string storage
- Delete capability by setting null

**Parameters**:

```typescript
key: string; // Unique storage key
```

**Returns**:

```typescript
[
  [isLoading: boolean, value: string | null],  // State tuple
  setValue: (value: string | null) => Promise<boolean>  // Setter function
]
```

**Basic Usage**:

```typescript
import { useStorageState } from '@/hooks/useStorageState';

function AuthScreen() {
  const [[isLoading, token], setToken] = useStorageState('auth-token');

  const handleLogin = async (newToken: string) => {
    await setToken(newToken);
    console.log('Token saved securely');
  };

  const handleLogout = async () => {
    await setToken(null); // Removes the stored value
    console.log('Token cleared');
  };

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <View>
      {token ? (
        <>
          <Text>Logged in!</Text>
          <Button onPress={handleLogout} title="Logout" />
        </>
      ) : (
        <LoginForm onLogin={handleLogin} />
      )}
    </View>
  );
}
```

**Use Cases**:

```typescript
// Authentication tokens
const [[, token], setToken] = useStorageState('session-token');

// User preferences
const [[, theme], setTheme] = useStorageState('user-theme');

// API keys
const [[, apiKey], setApiKey] = useStorageState('api-key');

// Last sync timestamp
const [[, lastSync], setLastSync] = useStorageState('last-sync');
```

**Security Notes**:

- ✅ **Native (iOS/Android)**: Data is encrypted using device-level encryption
- ⚠️ **Web**: Data stored in localStorage is NOT encrypted and accessible via dev tools
- 🔒 Use for: auth tokens, user preferences, non-critical settings
- ❌ Don't use for: passwords, credit cards, highly sensitive data on web

**Platform Differences**:
| Platform | Storage Method | Encrypted | Persistent | Size Limit |
|----------|---------------|-----------|------------|------------|
| iOS | Keychain | ✅ Yes | ✅ Yes | ~4KB |
| Android | SharedPreferences + Keystore | ✅ Yes | ✅ Yes | ~4KB |
| Web | localStorage | ❌ No | ✅ Yes | ~5-10MB |

---

## UI & Theme Hooks

### useThemeColor

**Purpose**: Get theme-aware colors that automatically adapt to light/dark mode

**Key Features**:

- Automatic theme detection
- Prop-based color overrides
- Fallback to theme constants
- Works with system theme changes
- Type-safe color names

**Parameters**:

```typescript
props: {
  light?: string;  // Optional light mode override
  dark?: string;   // Optional dark mode override
}
colorName: keyof Colors.light & keyof Colors.dark  // Theme color key
```

**Returns**:

```typescript
string; // Resolved color value (hex, rgb, etc.)
```

**Basic Usage**:

```typescript
import { useThemeColor } from '@/hooks/useThemeColor';

function ThemedButton({ lightColor, darkColor, title }) {
  const backgroundColor = useThemeColor(
    { light: lightColor, dark: darkColor },
    'background'
  );
  const textColor = useThemeColor({}, 'text');

  return (
    <TouchableOpacity style={{ backgroundColor }}>
      <Text style={{ color: textColor }}>{title}</Text>
    </TouchableOpacity>
  );
}

// Usage
<ThemedButton
  lightColor="#3498db"
  darkColor="#2980b9"
  title="Click Me"
/>
```

**Creating Themed Components**:

```typescript
function ThemedText({ lightColor, darkColor, style, children }) {
  const color = useThemeColor(
    { light: lightColor, dark: darkColor },
    'text'
  );

  return <Text style={[{ color }, style]}>{children}</Text>;
}

function ThemedView({ lightBg, darkBg, style, children }) {
  const backgroundColor = useThemeColor(
    { light: lightBg, dark: darkBg },
    'background'
  );

  return <View style={[{ backgroundColor }, style]}>{children}</View>;
}
```

**Advanced Usage with Multiple Colors**:

```typescript
function StyledCard() {
  const backgroundColor = useThemeColor({}, 'cardBackground');
  const borderColor = useThemeColor({}, 'border');
  const textColor = useThemeColor({}, 'text');
  const accentColor = useThemeColor({}, 'tint');

  return (
    <View style={{
      backgroundColor,
      borderColor,
      borderWidth: 1,
      padding: 16,
      borderRadius: 8
    }}>
      <Text style={{ color: textColor, fontSize: 18 }}>Card Title</Text>
      <Text style={{ color: accentColor }}>Accent Text</Text>
    </View>
  );
}
```

**Color Resolution Order**:

1. Check `props.light` or `props.dark` (based on current theme)
2. Fall back to `Colors.light[colorName]` or `Colors.dark[colorName]`

---

### useColorScheme

**Purpose**: Detect the current device color scheme (light/dark mode)

**Key Features**:

- Re-exports React Native's useColorScheme
- Automatically updates on system theme change
- Returns 'light', 'dark', or null

**Returns**:

```typescript
'light' | 'dark' | null; // Current color scheme
```

**Basic Usage**:

```typescript
import { useColorScheme } from '@/hooks/useColorScheme';

function ThemeAwareComponent() {
  const colorScheme = useColorScheme();

  return (
    <View>
      <Text>Current theme: {colorScheme || 'unknown'}</Text>
      {colorScheme === 'dark' ? (
        <DarkModeIcon />
      ) : (
        <LightModeIcon />
      )}
    </View>
  );
}
```

**With Conditional Styling**:

```typescript
function AdaptiveCard() {
  const colorScheme = useColorScheme();

  const cardStyle = {
    backgroundColor: colorScheme === 'dark' ? '#1a1a1a' : '#ffffff',
    borderColor: colorScheme === 'dark' ? '#333' : '#e0e0e0',
  };

  return <View style={cardStyle}>...</View>;
}
```

**Combine with useThemeColor**:

```typescript
function SmartThemedComponent() {
  const colorScheme = useColorScheme() ?? 'light';
  const backgroundColor = useThemeColor({}, 'background');

  console.log(`Using ${colorScheme} theme`);

  return <View style={{ backgroundColor }}>...</View>;
}
```

---

## Complete Integration Examples

### Example 1: Live Tracking Screen

Here's a complete example showing how all three hooks work together:

```typescript
import React, { useEffect, useState } from 'react';
import { View, Text, Button, FlatList } from 'react-native';
import { useBluetooth } from '@/hooks/useBluetooth';
import { useDeviceMonitoring } from '@/hooks/useDeviceMonitoring';
import { useSessionTimer } from '@/hooks/useSessionTimer';
import { formatTimeDuration } from '@/_utils/bleDataParsers';

function LiveTrackingScreen() {
  // Initialize all hooks
  const {
    devices,
    connectedDevices,
    isScanning,
    scanForDevices,
    connectToDevice,
    disconnectDevice,
    disconnectAllDevices
  } = useBluetooth();

  const {
    liveData,
    startDeviceMonitoring,
    resetLiveData,
    updateTimeDuration
  } = useDeviceMonitoring();

  const {
    elapsedTime,
    startSession,
    stopSession,
    isSessionActive
  } = useSessionTimer();

  // Sync timer with live data
  useEffect(() => {
    updateTimeDuration(elapsedTime);
  }, [elapsedTime, updateTimeDuration]);

  // Handle device connection
  const handleConnect = async (device) => {
    const success = await connectToDevice(device);

    if (success) {
      // Start session when first device connects
      if (connectedDevices.length === 0) {
        startSession();
      }

      // Start monitoring the device
      await startDeviceMonitoring(device, connectedDevices);
    }
  };

  // Handle disconnect all
  const handleDisconnectAll = async () => {
    await disconnectAllDevices();
    stopSession();
    resetLiveData();
  };

  return (
    <View style={{ padding: 20 }}>
      {/* Session Status */}
      <Text style={{ fontSize: 20, fontWeight: 'bold' }}>
        {isSessionActive ? 'Session Active' : 'No Active Session'}
      </Text>

      {/* Live Metrics */}
      {connectedDevices.length > 0 && (
        <View style={{ marginVertical: 20 }}>
          <Text>Time: {formatTimeDuration(liveData.timeDuration)}</Text>
          <Text>Heart Rate: {liveData.heartRate} bpm</Text>
          <Text>Power: {liveData.power} W</Text>
          <Text>Speed: {liveData.speed.toFixed(1)} km/h</Text>
          <Text>Cadence: {liveData.cadence} rpm</Text>
          <Text>Connected Devices: {connectedDevices.length}</Text>

          <Button
            onPress={handleDisconnectAll}
            title="Stop Session & Disconnect All"
            color="red"
          />
        </View>
      )}

      {/* Device Scanning */}
      {connectedDevices.length === 0 && (
        <>
          <Button
            onPress={scanForDevices}
            title={isScanning ? 'Stop Scanning' : 'Scan for Devices'}
          />

          {isScanning && (
            <Text style={{ marginTop: 10 }}>
              Scanning for devices... Found {devices.length}
            </Text>
          )}

          <FlatList
            data={devices}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <Button
                onPress={() => handleConnect(item)}
                title={`Connect to ${item.name}`}
              />
            )}
          />
        </>
      )}

      {/* Connected Devices List */}
      {connectedDevices.length > 0 && (
        <View style={{ marginTop: 20 }}>
          <Text style={{ fontWeight: 'bold' }}>Connected Sensors:</Text>
          {connectedDevices.map(device => (
            <View key={device.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text>{device.name}</Text>
              <Button
                onPress={() => disconnectDevice(device)}
                title="Disconnect"
              />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export default LiveTrackingScreen;
```

### Example 2: Athlete Calendar Dashboard

Combines calendar data with theming hooks:

```typescript
import { useAthleteCalendar } from '@/hooks/useAthleteCalendar';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useColorScheme } from '@/hooks/useColorScheme';

function CalendarDashboard({ athleteTeams }: { athleteTeams: string[] }) {
  const colorScheme = useColorScheme();
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const accentColor = useThemeColor({}, 'tint');

  // Get current month's sessions
  const today = new Date();
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);

  const sessions = useAthleteCalendar({
    teamIds: athleteTeams,
    from: startOfMonth,
    to: endOfMonth
  });

  // Group sessions by date
  const sessionsByDate = sessions.reduce((acc, session) => {
    const dateKey = session.startAt.toDateString();
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(session);
    return acc;
  }, {} as Record<string, typeof sessions>);

  return (
    <ScrollView style={{ flex: 1, backgroundColor }}>
      <View style={{ padding: 16 }}>
        <Text style={{ fontSize: 24, fontWeight: 'bold', color: textColor }}>
          {today.toLocaleString('default', { month: 'long', year: 'numeric' })}
        </Text>
        <Text style={{ fontSize: 16, color: accentColor, marginBottom: 20 }}>
          {sessions.length} sessions scheduled
        </Text>

        {Object.entries(sessionsByDate).map(([date, daySessions]) => (
          <View key={date} style={{ marginBottom: 20 }}>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: textColor,
              marginBottom: 8
            }}>
              {new Date(date).toLocaleDateString('default', {
                weekday: 'long',
                month: 'short',
                day: 'numeric'
              })}
            </Text>

            {daySessions.map(session => (
              <View
                key={session.id}
                style={{
                  backgroundColor: colorScheme === 'dark' ? '#2a2a2a' : '#f5f5f5',
                  padding: 12,
                  borderRadius: 8,
                  marginBottom: 8,
                  borderLeftWidth: 4,
                  borderLeftColor: accentColor,
                }}
              >
                <Text style={{ fontSize: 16, fontWeight: '500', color: textColor }}>
                  {session.title}
                </Text>
                <Text style={{ fontSize: 14, color: textColor, opacity: 0.7 }}>
                  {session.startAt.toLocaleTimeString('default', {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </Text>
                {session.location && (
                  <Text style={{ fontSize: 14, color: accentColor }}>
                    📍 {session.location}
                  </Text>
                )}
              </View>
            ))}
          </View>
        ))}

        {sessions.length === 0 && (
          <Text style={{ textAlign: 'center', color: textColor, opacity: 0.5 }}>
            No sessions scheduled this month
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

export default CalendarDashboard;
```

### Example 3: Coach Team Management with Session Filtering

Using useTeamSessionsFeed for coach management:

```typescript
import { useTeamSessionsFeed } from '@/hooks/useTeamSessions';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useState } from 'react';

function CoachTeamManagement({ teamId, userId }) {
  const [filterMode, setFilterMode] = useState<'all' | 'mine'>('all');
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');

  // Fetch sessions with dynamic filtering
  const { sessions, loading, error } = useTeamSessionsFeed({
    teamId: teamId,
    createdBy: filterMode === 'mine' ? userId : null,
    dateFrom: new Date(), // From today onwards
  });

  if (loading) return <LoadingSpinner />;
  if (error) {
    return (
      <View style={{ backgroundColor, padding: 16 }}>
        <Text style={{ color: 'red' }}>Error loading sessions</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor }}>
      {/* Filter Toggle */}
      <View style={{ flexDirection: 'row', padding: 16, gap: 8 }}>
        <Button
          onPress={() => setFilterMode('all')}
          title="All Sessions"
          color={filterMode === 'all' ? 'blue' : 'gray'}
        />
        <Button
          onPress={() => setFilterMode('mine')}
          title="My Sessions"
          color={filterMode === 'mine' ? 'blue' : 'gray'}
        />
      </View>

      {/* Session List */}
      <ScrollView>
        <Text style={{ fontSize: 18, fontWeight: 'bold', color: textColor, padding: 16 }}>
          {filterMode === 'all' ? 'All Team Sessions' : 'Sessions I Created'}
        </Text>
        <Text style={{ color: textColor, paddingHorizontal: 16, marginBottom: 16 }}>
          {sessions.length} upcoming session(s)
        </Text>

        {sessions.map((session) => (
          <View
            key={session.id}
            style={{
              margin: 8,
              padding: 16,
              borderRadius: 8,
              backgroundColor: textColor === '#000' ? '#f5f5f5' : '#2a2a2a',
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: '600', color: textColor }}>
              {session.title}
            </Text>
            <Text style={{ color: textColor, opacity: 0.7 }}>
              📅 {session.startAt.toDate().toLocaleDateString()} at{' '}
              {session.startAt.toDate().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit'
              })}
            </Text>
            {session.location && (
              <Text style={{ color: textColor, opacity: 0.7 }}>
                📍 {session.location}
              </Text>
            )}
            {session.coachNote && (
              <Text style={{ color: textColor, marginTop: 8, fontStyle: 'italic' }}>
                Note: {session.coachNote}
              </Text>
            )}
          </View>
        ))}

        {sessions.length === 0 && (
          <Text style={{ textAlign: 'center', color: textColor, opacity: 0.5, marginTop: 40 }}>
            {filterMode === 'all'
              ? 'No upcoming sessions for this team'
              : 'You haven\'t created any upcoming sessions'}
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

export default CoachTeamManagement;
```

### Example 4: Multi-Team Athlete Dashboard

Using useUpcomingSessionsForTeams with calendar navigation:

```typescript
import { useUpcomingSessionsForTeams, useFocusDateBySessionId } from '@/hooks/useTeamSessions';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useState, useRef } from 'react';

function AthleteHomeDashboard({ athleteTeamIds }) {
  const [focusSessionId, setFocusSessionId] = useState<string | null>(null);
  const calendarRef = useRef(null);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const accentColor = useThemeColor({}, 'tint');

  // Get upcoming sessions across all athlete's teams
  const { sessions, loading, error } = useUpcomingSessionsForTeams({
    teamIds: athleteTeamIds,
    dateFrom: new Date(),
    dateTo: addDays(new Date(), 14), // Next 2 weeks
  });

  // Navigate calendar when session is tapped
  useFocusDateBySessionId(focusSessionId, (dateString) => {
    console.log(`Navigating to ${dateString}`);
    // Scroll calendar to session date
    calendarRef.current?.scrollToDate(dateString);
    // Could also navigate to day view
    // navigation.navigate('DayView', { date: dateString });
  });

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor }}>
        <ActivityIndicator size="large" color={accentColor} />
        <Text style={{ color: textColor, marginTop: 16 }}>Loading your schedule...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ flex: 1, backgroundColor, padding: 16 }}>
        <Text style={{ color: 'red', fontSize: 16 }}>
          Failed to load sessions. Please check your connection.
        </Text>
      </View>
    );
  }

  // Group sessions by date
  const sessionsByDate = sessions.reduce((acc, session) => {
    const dateKey = session.startAt.toDate().toDateString();
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(session);
    return acc;
  }, {} as Record<string, typeof sessions>);

  return (
    <ScrollView style={{ flex: 1, backgroundColor }}>
      <View style={{ padding: 16 }}>
        {/* Header */}
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: textColor }}>
          My Schedule
        </Text>
        <Text style={{ fontSize: 16, color: accentColor, marginTop: 4, marginBottom: 24 }}>
          {sessions.length} session(s) in the next 2 weeks
        </Text>

        {/* Sessions grouped by date */}
        {Object.entries(sessionsByDate).map(([dateString, daySessions]) => {
          const date = new Date(dateString);
          const isToday = date.toDateString() === new Date().toDateString();
          const isTomorrow = date.toDateString() === addDays(new Date(), 1).toDateString();

          return (
            <View key={dateString} style={{ marginBottom: 24 }}>
              {/* Date Header */}
              <Text style={{
                fontSize: 18,
                fontWeight: '600',
                color: textColor,
                marginBottom: 12,
              }}>
                {isToday ? '🔥 Today' : isTomorrow ? '📅 Tomorrow' : ''} {' '}
                {date.toLocaleDateString('default', {
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric',
                })}
              </Text>

              {/* Sessions for this date */}
              {daySessions.map((session) => (
                <TouchableOpacity
                  key={session.id}
                  onPress={() => setFocusSessionId(session.id)}
                  style={{
                    backgroundColor: textColor === '#000' ? '#f5f5f5' : '#2a2a2a',
                    padding: 16,
                    borderRadius: 12,
                    marginBottom: 12,
                    borderLeftWidth: 4,
                    borderLeftColor: accentColor,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 16, fontWeight: '600', color: textColor }}>
                        {session.title}
                      </Text>
                      <Text style={{ fontSize: 14, color: textColor, opacity: 0.7, marginTop: 4 }}>
                        🏆 {session.teamName}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 14, fontWeight: '500', color: accentColor }}>
                      {session.startAt.toDate().toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>

                  {session.location && (
                    <Text style={{ fontSize: 14, color: textColor, opacity: 0.7, marginTop: 8 }}>
                      📍 {session.location}
                    </Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          );
        })}

        {/* Empty State */}
        {sessions.length === 0 && (
          <View style={{ alignItems: 'center', marginTop: 60 }}>
            <Text style={{ fontSize: 48, marginBottom: 16 }}>📭</Text>
            <Text style={{ fontSize: 18, color: textColor, opacity: 0.5, textAlign: 'center' }}>
              No upcoming sessions
            </Text>
            <Text style={{ fontSize: 14, color: textColor, opacity: 0.4, textAlign: 'center', marginTop: 8 }}>
              Check back later for your training schedule
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

// Helper function
function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export default AthleteHomeDashboard;
```

### Example 5: Persistent Auth Flow

Using useStorageState for authentication:

```typescript
import { useStorageState } from '@/hooks/useStorageState';
import { useEffect } from 'react';

function AuthProvider({ children }) {
  const [[isLoading, authToken], setAuthToken] = useStorageState('auth-token');
  const [[, userId], setUserId] = useStorageState('user-id');
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    if (!isLoading && authToken) {
      // Validate token on app startup
      validateToken(authToken).then(valid => {
        setIsAuthenticated(valid);
        if (!valid) {
          // Token expired, clear it
          setAuthToken(null);
          setUserId(null);
        }
      });
    }
  }, [isLoading, authToken]);

  const login = async (email: string, password: string) => {
    try {
      const response = await fetch('https://api.example.com/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok) {
        await setAuthToken(data.token);
        await setUserId(data.userId);
        setIsAuthenticated(true);
        return { success: true };
      }

      return { success: false, error: data.message };
    } catch (error) {
      console.error('Login failed:', error);
      return { success: false, error: 'Network error' };
    }
  };

  const logout = async () => {
    await setAuthToken(null);
    await setUserId(null);
    setIsAuthenticated(false);
  };

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
```

---

## Best Practices

### 1. Hook Ordering

Always call hooks in the same order at the component's top level:

```typescript
// ✅ Correct
const bluetooth = useBluetooth();
const monitoring = useDeviceMonitoring();
const timer = useSessionTimer();

// ❌ Wrong - conditional hook call
if (condition) {
  const bluetooth = useBluetooth(); // Never do this!
}
```

### 2. Live Tracking Session Management

Start the session timer when the first device connects:

```typescript
useEffect(() => {
  if (connectedDevices.length > 0 && !isSessionActive) {
    startSession();
  }
}, [connectedDevices.length, isSessionActive]);
```

### 3. Cleanup and Resource Management

Always clean up resources when unmounting or stopping sessions:

```typescript
useEffect(() => {
  return () => {
    // Cleanup on unmount
    disconnectAllDevices();
    stopSession();
    resetLiveData();
  };
}, []);
```

### 4. Error Handling with Sentry

All hooks include Sentry logging, but you should still handle UI-level feedback:

```typescript
const handleConnect = async (device) => {
  try {
    const success = await connectToDevice(device);
    if (!success) {
      // User-friendly error message
      Alert.alert('Connection Failed', 'Please try again');
    }
  } catch (error) {
    // Sentry captures this automatically in the hook
    Alert.alert('Error', 'An unexpected error occurred');
  }
};
```

### 5. Permission Checking (BLE)

Always check permissions before scanning for devices:

```typescript
const { permissionsGranted, scanForDevices } = useBluetooth();

const handleScan = () => {
  if (!permissionsGranted) {
    Alert.alert(
      'Permissions Required',
      'Please grant Bluetooth permissions in settings'
    );
    return;
  }
  scanForDevices();
};
```

### 6. Time Synchronization in Live Tracking

Sync the session timer with live data display:

```typescript
const { elapsedTime } = useSessionTimer();
const { updateTimeDuration } = useDeviceMonitoring();

useEffect(() => {
  updateTimeDuration(elapsedTime);
}, [elapsedTime, updateTimeDuration]);
```

### 7. Calendar Data Optimization

Use appropriate date ranges to minimize Firestore reads:

```typescript
// ✅ Good - Only fetch what you need
const today = new Date();
const weekStart = new Date(today);
weekStart.setDate(today.getDate() - today.getDay());
const weekEnd = new Date(weekStart);
weekEnd.setDate(weekStart.getDate() + 7);

const sessions = useAthleteCalendar({
  teamIds,
  from: weekStart,
  to: weekEnd,
});

// ❌ Bad - Fetching entire year
const yearSessions = useAthleteCalendar({
  teamIds,
  from: new Date('2025-01-01'),
  to: new Date('2025-12-31'),
});
```

### 8. Secure Storage Best Practices

Store sensitive data appropriately:

```typescript
// ✅ Good - Use secure storage for auth tokens
const [[, token], setToken] = useStorageState('auth-token');

// ✅ Good - User preferences in storage
const [[, theme], setTheme] = useStorageState('preferred-theme');

// ❌ Bad - Don't store passwords directly
const [[, password], setPassword] = useStorageState('password'); // Never do this!

// ⚠️ Warning - localStorage on web is NOT encrypted
// Sensitive data may be accessible in browser dev tools
```

### 9. Theme Hook Optimization

Minimize re-renders by combining theme hooks effectively:

```typescript
// ✅ Efficient - Call once per component
function ThemedCard() {
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const borderColor = useThemeColor({}, 'border');

  return <View style={{ backgroundColor, borderColor }}>...</View>;
}

// ❌ Inefficient - Multiple nested components each calling useThemeColor
function ParentCard() {
  return (
    <CardWrapper> {/* calls useThemeColor */}
      <CardTitle> {/* calls useThemeColor */}
        <CardText> {/* calls useThemeColor */}
          Content
        </CardText>
      </CardTitle>
    </CardWrapper>
  );
}
```

### 10. Memoization for Performance

Use `useMemo` and `useCallback` with hook returns when appropriate:

```typescript
function PerformantComponent() {
  const { scanForDevices, connectToDevice } = useBluetooth();

  // ✅ Memoize expensive handlers
  const handleScan = useCallback(() => {
    scanForDevices();
  }, [scanForDevices]);

  const filteredDevices = useMemo(() => {
    return devices.filter(d => d.name?.includes('Polar'));
  }, [devices]);

  return <DeviceList devices={filteredDevices} onScan={handleScan} />;
}
```

### 11. Choosing the Right Session Hook

Select the appropriate hook based on your use case:

```typescript
// ✅ Athlete viewing their calendar across multiple teams
// Use: useAthleteCalendar
const sessions = useAthleteCalendar({
  teamIds: userTeamIds,
  from: startOfMonth,
  to: endOfMonth,
});

// ✅ Athlete dashboard with upcoming sessions and loading state
// Use: useUpcomingSessionsForTeams
const { sessions, loading } = useUpcomingSessionsForTeams({
  teamIds: userTeamIds,
  dateFrom: new Date(),
});

// ✅ Coach managing a specific team's sessions
// Use: useTeamSessionsFeed
const { sessions, loading } = useTeamSessionsFeed({
  teamId: selectedTeam,
  createdBy: coachId, // Optional: filter by creator
  dateFrom: new Date(),
});

// ✅ Calendar navigation from notification/deep link
// Use: useFocusDateBySessionId
useFocusDateBySessionId(notificationSessionId, (dateString) => {
  calendarRef.current?.scrollToDate(dateString);
});
```

**Decision Matrix**:

| Scenario                         | Hook to Use                   | Reason                                          |
| -------------------------------- | ----------------------------- | ----------------------------------------------- |
| Multi-team athlete calendar view | `useAthleteCalendar`          | Optimized for athlete use, simple API           |
| Multi-team with loading states   | `useUpcomingSessionsForTeams` | Provides loading/error states, detailed logging |
| Single team management           | `useTeamSessionsFeed`         | Flexible filtering, coach-focused               |
| Filter by creator                | `useTeamSessionsFeed`         | Only hook with creator filter                   |
| Calendar date navigation         | `useFocusDateBySessionId`     | Designed for this specific use case             |

---

## Troubleshooting

### Live Tracking Issues

#### No Devices Found During Scan

**Possible Causes**:

- Bluetooth permissions not granted
- Bluetooth disabled on device
- Sensors not in pairing mode
- Location services disabled (Android)

**Solutions**:

1. Check `permissionsGranted` value
2. Ensure Bluetooth is enabled in device settings
3. Put sensors in pairing mode (consult sensor manual)
4. Enable location services on Android (required for BLE scanning)
5. Check Sentry logs for permission errors

#### Connected But No Data

**Possible Causes**:

- Sensor not transmitting
- Wrong sensor type
- Battery low on sensor
- Incorrect service/characteristic UUID

**Solutions**:

1. Check sensor battery level
2. Verify sensor is transmitting (usually has LED indicator)
3. Try disconnecting and reconnecting
4. Ensure sensor supports required BLE characteristics
5. Check Sentry logs for monitoring errors

#### Timer Not Updating

**Possible Causes**:

- Session not started with `startSession()`
- Component unmounted prematurely
- Interval not running

**Solutions**:

1. Verify `isSessionActive` is `true`
2. Check `sessionStartTime` is not `null`
3. Ensure component remains mounted during session
4. Check console for interval errors

#### Multiple Device Connection Issues

**Possible Causes**:

- Bluetooth interference
- Too many simultaneous connections
- Device hardware limitations

**Solutions**:

1. Connect devices one at a time (5-second intervals)
2. Limit to 3-4 simultaneous connections
3. Ensure devices are close to phone (< 10 meters)
4. Restart Bluetooth if connections fail repeatedly

---

### Data Management Issues

#### Calendar Not Loading Sessions

**Possible Causes**:

- Empty `teamIds` array
- Firestore connection issues
- Date range too narrow
- Team IDs invalid or expired

**Solutions**:

1. Verify `teamIds` array is not empty
2. Check internet connection
3. Expand date range (e.g., full month instead of single day)
4. Validate team IDs exist in Firestore
5. Check Firestore console for query errors

#### Calendar Shows Stale Data

**Possible Causes**:

- Real-time listener not re-subscribing
- Component not re-rendering
- Date range not updating

**Solutions**:

1. Ensure date range changes trigger re-query
2. Check dependencies in `useEffect`
3. Force re-mount component to reset listener
4. Verify Firestore rules allow real-time access

#### Team Sessions Not Loading (useTeamSessionsFeed)

**Possible Causes**:

- No sessions match the filters
- Firestore permissions issue
- Invalid team ID or date range
- Network connectivity issues

**Solutions**:

1. Check `error` state from hook return:
   ```typescript
   const { sessions, loading, error } = useTeamSessionsFeed({ ... });
   if (error) console.error('Firestore error:', error);
   ```
2. Verify team ID exists in Firestore
3. Check Firestore security rules allow read access
4. Test with broader date range or fewer filters
5. Check browser/app console for Firestore errors

#### useUpcomingSessionsForTeams Returns Empty Array

**Possible Causes**:

- No upcoming sessions for those teams
- Date range excludes all sessions
- Team IDs array is empty
- Chunking issue with large team arrays

**Solutions**:

1. Check console logs (hook has extensive logging with emojis):
   ```
   🔄 [useUpcomingSessionsForTeams] Effect triggered
   🔢 Created 3 chunks for Firestore 'in' query
   📨 Listener callback - Received 5 docs for chunk
   ```
2. Verify team IDs array is not empty: `console.log('Teams:', teamIds)`
3. Test with known team that has sessions
4. Check date filters (defaults to today onwards)
5. Verify `dateFrom` is not in the far future

#### useFocusDateBySessionId Not Calling Callback

**Possible Causes**:

- Session ID doesn't exist
- Session has no startAt field
- Component unmounted before fetch completed
- focusEventId is null or undefined

**Solutions**:

1. Verify session ID is valid
2. Check session document has `startAt` field
3. Ensure callback is stable (use `useCallback` if needed)
4. Log focusEventId to verify it's being passed correctly:
   ```typescript
   console.log('Focusing on session:', focusEventId);
   useFocusDateBySessionId(focusEventId, (ymd) => {
     console.log('Resolved to date:', ymd);
   });
   ```

#### Team Sessions Not Loading (useTeamSessionsFeed)

**Possible Causes**:

- No sessions match the filters
- Firestore permissions issue
- Invalid team ID or date range
- Network connectivity issues

**Solutions**:

1. Check `error` state from hook return:
   ```typescript
   const { sessions, loading, error } = useTeamSessionsFeed({ ... });
   if (error) console.error('Firestore error:', error);
   ```
2. Verify team ID exists in Firestore
3. Check Firestore security rules allow read access
4. Test with broader date range or fewer filters
5. Check browser/app console for Firestore errors

#### useUpcomingSessionsForTeams Returns Empty Array

**Possible Causes**:

- No upcoming sessions for those teams
- Date range excludes all sessions
- Team IDs array is empty
- Chunking issue with large team arrays

**Solutions**:

1. Check console logs (hook has extensive logging with emojis):
   ```
   🔄 [useUpcomingSessionsForTeams] Effect triggered
   🔢 Created 3 chunks for Firestore 'in' query
   📨 Listener callback - Received 5 docs for chunk
   ```
2. Verify team IDs array is not empty: `console.log('Teams:', teamIds)`
3. Test with known team that has sessions
4. Check date filters (defaults to today onwards)
5. Verify `dateFrom` is not in the far future

#### useFocusDateBySessionId Not Calling Callback

**Possible Causes**:

- Session ID doesn't exist
- Session has no startAt field
- Component unmounted before fetch completed
- focusEventId is null or undefined

**Solutions**:

1. Verify session ID is valid
2. Check session document has `startAt` field
3. Ensure callback is stable (use `useCallback` if needed)
4. Log focusEventId to verify it's being passed correctly:
   ```typescript
   console.log('Focusing on session:', focusEventId);
   useFocusDateBySessionId(focusEventId, (ymd) => {
     console.log('Resolved to date:', ymd);
   });
   ```

#### Storage Not Persisting Data

**Possible Causes**:

- Async operation not awaited
- Platform storage unavailable
- Storage quota exceeded (web only)

**Solutions**:

1. Always `await` the `setValue` function:
   ```typescript
   await setToken(newToken); // ✅ Correct
   setToken(newToken); // ❌ May not persist
   ```
2. Check platform-specific storage availability
3. On web, check localStorage quota in dev tools
4. Verify SecureStore is properly installed (native)

#### Storage Value Always `null`

**Possible Causes**:

- Reading before `isLoading` completes
- Key name typo/mismatch
- Value was never set

**Solutions**:

1. Always check `isLoading`:
   ```typescript
   const [[isLoading, value], setValue] = useStorageState('key');
   if (isLoading) return <Loading />;
   ```
2. Verify storage key spelling is consistent
3. Check if value was successfully set previously

---

### Theme & UI Issues

#### Colors Not Updating on Theme Change

**Possible Causes**:

- Not using `useThemeColor` hook
- Hardcoded color values
- Component not re-rendering on theme change

**Solutions**:

1. Use `useThemeColor` instead of hardcoded colors:

   ```typescript
   // ✅ Theme-aware
   const bg = useThemeColor({}, 'background');

   // ❌ Hardcoded
   const bg = '#ffffff';
   ```

2. Ensure component re-renders on theme change
3. Check if `useColorScheme` is returning correct value

#### `useColorScheme` Returns `null`

**Possible Causes**:

- System theme not set
- Device doesn't support auto theme detection

**Solutions**:

1. Provide a default value:
   ```typescript
   const colorScheme = useColorScheme() ?? 'light';
   ```
2. Set explicit theme in device settings
3. Fall back to manual theme selection in app

#### Theme Flicker on App Load

**Possible Causes**:

- Theme loading delay
- Component renders before theme resolves

**Solutions**:

1. Show splash screen until theme loads
2. Set default theme immediately:
   ```typescript
   const colorScheme = useColorScheme() ?? 'light';
   ```
3. Use `React.Suspense` for lazy-loaded themed components

---

### Performance Issues

#### Slow Calendar Queries

**Possible Causes**:

- Too many team IDs (50+)
- Large date ranges
- Missing Firestore indexes
- Multiple simultaneous listeners (useUpcomingSessionsForTeams with many teams)
- Multiple simultaneous listeners (useUpcomingSessionsForTeams with many teams)

**Solutions**:

1. Limit date ranges to 30-90 days maximum
2. Consider pagination for 50+ teams
3. Create composite Firestore indexes:
   - Index on `teamId` + `startAt` (ascending)
   - Index on `createdBy` + `startAt` (ascending)
4. Use `useAthleteCalendar` for multi-team athlete views (optimized)
5. Use `useTeamSessionsFeed` for single-team coach views
6. Monitor chunk count in console for `useUpcomingSessionsForTeams`
7. Consider pagination for 50+ teams
8. Create composite Firestore indexes:
   - Index on `teamId` + `startAt` (ascending)
   - Index on `createdBy` + `startAt` (ascending)
9. Use `useAthleteCalendar` for multi-team athlete views (optimized)
10. Use `useTeamSessionsFeed` for single-team coach views
11. Monitor chunk count in console for `useUpcomingSessionsForTeams`

#### Memory Leaks with BLE

**Possible Causes**:

- Listeners not cleaned up
- Devices not disconnected on unmount

**Solutions**:

1. Always clean up in `useEffect` return:
   ```typescript
   useEffect(() => {
     return () => {
       disconnectAllDevices();
       stopSession();
     };
   }, []);
   ```
2. Disconnect devices before navigating away
3. Check Sentry for memory warnings

#### App Freezing During Scan

**Possible Causes**:

- Too many discovered devices
- Main thread blocked

**Solutions**:

1. Limit scan duration to 10-15 seconds
2. Filter devices by name/signal strength
3. Use device name filtering:
   ```typescript
   const filteredDevices = devices.filter((d) =>
     d.name?.toLowerCase().includes('polar')
   );
   ```

---

## Additional Resources

### Official Documentation

- **React Native Hooks**: [React Native Hooks API](https://reactnative.dev/docs/hooks)
- **Bluetooth**: [Bluetooth SIG Specifications](https://www.bluetooth.com/specifications/specs/)
- **BLE Library**: [react-native-ble-plx Documentation](https://github.com/dotintent/react-native-ble-plx)
- **Error Tracking**: [Sentry React Native Documentation](https://docs.sentry.io/platforms/react-native/)
- **Firestore**: [Firebase Firestore Documentation](https://firebase.google.com/docs/firestore)
- **Secure Storage**: [Expo SecureStore API](https://docs.expo.dev/versions/latest/sdk/securestore/)

### BLE Sensor Protocols

- **Heart Rate Service**: UUID `0x180D`
- **Cycling Speed & Cadence**: UUID `0x1816`
- **Cycling Power**: UUID `0x1818`
- **Battery Service**: UUID `0x180F`

### Useful Tools

- **nRF Connect** (Mobile): Test BLE connections and debug sensors
- **Firestore Emulator**: Local testing for calendar queries
- **React Native Debugger**: Debug hooks and state
- **Sentry Dashboard**: Monitor errors in production

---

## Hook Dependencies

Understanding hook dependencies helps with troubleshooting:

```
useBluetooth
├── react-native-ble-plx (BLE manager)
├── @sentry/react-native (error tracking)
└── PermissionsAndroid (Android only)

useDeviceMonitoring
├── useBluetooth (device management)
├── bleDataParsers (data parsing utilities)
└── @sentry/react-native

useSessionTimer
└── React.useState, React.useEffect (native hooks)

useAthleteCalendar
├── Firebase Firestore (real-time database)
├── React.useState, React.useEffect, React.useMemo
└── onSnapshot (real-time listener)

useTeamSessionsFeed
├── Firebase Firestore (real-time database)
├── listenToCollection (optimized listener)
├── React.useState, React.useEffect, React.useMemo
└── onSnapshot (real-time listener)

useTeamSessionsFeed
├── Firebase Firestore (real-time database)
├── listenToCollection (optimized listener)
└── React.useState, React.useEffect

useUpcomingSessionsForTeams
├── Firebase Firestore (real-time database)
├── listenToCollection (optimized listener)
├── Map (for deduplication)
└── React.useState, React.useEffect, React.useMemo

useFocusDateBySessionId
├── Firebase Firestore (getDocument)
└── React.useEffect

useUpcomingSessionsForTeams
├── Firebase Firestore (real-time database)
├── listenToCollection (optimized listener)
├── Map (for deduplication)
└── React.useState, React.useEffect, React.useMemo

useFocusDateBySessionId
├── Firebase Firestore (getDocument)
└── React.useEffect

useStorageState
├── expo-secure-store (native storage)
└── localStorage (web fallback)

useThemeColor
├── useColorScheme (theme detection)
└── Colors constants

useColorScheme
└── React Native Appearance API
```

---

## Testing Hooks

### Unit Testing with Jest

```typescript
import { renderHook, act } from '@testing-library/react-hooks';
import { useSessionTimer } from '@/hooks/useSessionTimer';

describe('useSessionTimer', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should start and track elapsed time', () => {
    const { result } = renderHook(() => useSessionTimer());

    expect(result.current.isSessionActive).toBe(false);
    expect(result.current.elapsedTime).toBe(0);

    act(() => {
      result.current.startSession();
    });

    expect(result.current.isSessionActive).toBe(true);

    act(() => {
      jest.advanceTimersByTime(5000);
    });

    expect(result.current.elapsedTime).toBeGreaterThanOrEqual(5);
  });
});
```

### Integration Testing

```typescript
import { render, waitFor } from '@testing-library/react-native';
import LiveTrackingScreen from '@/app/live-tracking';

describe('LiveTrackingScreen', () => {
  it('should initialize all hooks correctly', async () => {
    const { getByText } = render(<LiveTrackingScreen />);

    await waitFor(() => {
      expect(getByText('Scan for Devices')).toBeTruthy();
    });
  });
});
```

---

## Support

For issues or questions about these hooks:

### 1. Self-Help Resources

- **JSDoc Comments**: Each hook file contains detailed inline documentation
- **This README**: Comprehensive examples and troubleshooting
- **Sentry Dashboard**: Check for error logs and breadcrumbs
- **Console Logs**: Enable verbose logging in development

### 2. Debugging Checklist

Before asking for help, verify:

- [ ] Read the hook's JSDoc documentation
- [ ] Checked relevant troubleshooting section above
- [ ] Reviewed Sentry logs for your issue
- [ ] Tested with the basic usage example
- [ ] Verified all dependencies are installed
- [ ] Checked for similar issues in git history

### 3. Reporting Issues

When reporting a hook-related issue, include:

1. **Hook name** (e.g., `useBluetooth`)
2. **Platform** (iOS, Android, Web)
3. **Code snippet** showing hook usage
4. **Expected behavior** vs **actual behavior**
5. **Sentry error ID** (if available)
6. **Steps to reproduce** the issue
7. **Device info** (OS version, React Native version)

### 4. Contributing

To improve these hooks:

1. Follow existing JSDoc patterns
2. Add Sentry logging for errors
3. Include unit tests for new functionality
4. Update this README with examples
5. Test on iOS, Android, and Web platforms

---

## Changelog

### 2025-11-17

- ✅ Documented all 10 hooks comprehensively
- ✅ Added `useTeamSessionsFeed`, `useUpcomingSessionsForTeams`, `useFocusDateBySessionId` documentation
- ✅ Added comparison table: `useAthleteCalendar` vs `useTeamSessionsFeed`
- ✅ Expanded troubleshooting for all session hooks
- ✅ Updated hook dependencies with new session hooks
- ✅ Added deep linking and calendar navigation examples
- ✅ Enhanced performance notes for multi-team queries

### 2025-11-17

- ✅ Documented all 10 hooks comprehensively
- ✅ Added `useTeamSessionsFeed`, `useUpcomingSessionsForTeams`, `useFocusDateBySessionId` documentation
- ✅ Added comparison table: `useAthleteCalendar` vs `useTeamSessionsFeed`
- ✅ Expanded troubleshooting for all session hooks
- ✅ Updated hook dependencies with new session hooks
- ✅ Added deep linking and calendar navigation examples
- ✅ Enhanced performance notes for multi-team queries

### 2025-01-29

- ✅ Added comprehensive JSDoc to all hooks
- ✅ Expanded README to cover all 7 hooks
- ✅ Added integration examples for calendar and auth
- ✅ Enhanced troubleshooting section with all hooks
- ✅ Added testing guidelines

### 2024-10-29

- ✅ Created `useBluetooth`, `useDeviceMonitoring`, `useSessionTimer`
- ✅ Extracted live tracking components
- ✅ Added Sentry error tracking
- ✅ Initial README documentation

---

**Documentation Version**: 3.0  
**Last Updated**: November 17, 2025  
**Documentation Version**: 3.0  
**Last Updated**: November 17, 2025  
**Maintained By**: TrackPeloton Development Team
