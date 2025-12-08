# Athlete Side

This directory contains the screens and components specific to the Athlete user role in the TrackPeloton application.

## Overview

The Athlete Side provides athletes with a comprehensive interface to view and manage their training sessions, track performance metrics, communicate with coaches and team members, and monitor their fitness progress. This interface is specifically designed for users with the "athlete" role and focuses on personal training management and team participation.

### Key Capabilities
- View training schedules across multiple teams
- Track personal performance and fitness metrics
- Connect and monitor Bluetooth fitness sensors
- Real-time communication with coaches and teammates
- Calendar integration for session management
- Optional role transition to become a coach
- Route visualization and workout analysis

## Available Screens

### Home (`index.tsx`)

The main dashboard for athletes featuring:

- **Personalized Greeting**: Dynamic greeting messages based on time of day
- **Session Filters**: Filter training sessions by:
  - Today's sessions
  - Next 7 days
  - All upcoming sessions
- **Session Cards**: Display training sessions with:
  - Session title and time
  - Location information
  - Coach notes
  - Team association
- **Session Management**: View sessions fetched from Firebase Firestore
- **Date-based Filtering**: Automatically categorizes sessions by date
- **Team-based Organization**: Sessions grouped by team membership

### Calendar (`calendar.tsx`)

Comprehensive calendar and session creation interface:

- **Monthly Calendar View**: Visual calendar with marked event dates
- **Session Creation**: Create new training sessions with:
  - Team selection (chip-based multi-team selector)
  - Event title and description
  - Start and end date/time selection
  - Location input
  - Duration calculation (in minutes)
- **Team Integration**:
  - Load teams from Firestore
  - Display team colors and descriptions
  - Filter by selected team
- **Event Management**:
  - View events on specific dates
  - Edit existing sessions
  - Integration with device calendar (expo-calendar)
- **Real-time Sync**: Automatic updates from Firebase Firestore
- **Date Navigation**: Navigate months and select specific dates

### Performance (`performance.tsx`)

Performance tracking and visualization:

- **Route Visualization**:
  - Google Maps integration showing workout routes
  - Polyline rendering for run/cycle paths (e.g., Nose Creek Loop)
  - Interactive map with custom zoom and positioning
- **Performance Metrics**:
  - Average Power (watts)
  - Distance covered (km)
  - Elapsed time
  - Paused time
  - Heart Rate data
  - Cadence (rpm)
  - Calories burned
- **Statistics Grid**: Visual display of key performance indicators
- **Real-time Date Display**: Shows current workout date

### Messenger (`messenger.tsx`)

Team communication and chat functionality:

- **Chat List**: View all active conversations
- **Chat Creation**: Create new chat rooms with custom names
- **Avatar System**:
  - Color-coded avatars based on user names
  - Pastel color generation for visual distinction
- **Real-time Updates**: Live chat updates via Firebase Firestore
- **Message Threading**: Navigate to individual chat rooms
- **Input Sanitization**: Security measures for chat names (max 32 chars, alphanumeric only)
- **Duplicate Prevention**: Checks for existing chat names before creation

### Sign Up as Coach (`signUpAsCoach.tsx`)

Role transition functionality:

- Allows athletes to register as coaches
- Available only for users with "athlete" role
- Conditional rendering in tab navigation

### Chat Detail (`chat/[chatId].tsx`)

Individual chat room interface:

- Dynamic routing for specific conversations
- Hidden from tab bar (direct navigation only)

## Technical Implementation

### Authentication & Authorization

- Uses Firebase Authentication via `useSession()` context
- Role-based access control (athlete role validation)
- Google Sign-in integration

### Data Management

- **Firebase Firestore**: Real-time database for sessions, teams, and chats
- **Collections Used**:
  - `teamSessions`: Training session data
  - `teams`: Team information
  - `chats`: Conversation data
- **Real-time Listeners**: `onSnapshot` for live data updates
- **Query Optimization**: Ordered queries and filtered results

### UI Components

- Tab-based navigation with 5 main tabs (Home, Calendar, Performance, Messenger, Sign Up)
- Haptic feedback on tab interactions
- Platform-specific styling (iOS blur effects)
- Color scheme support (light/dark mode)
- Material Community Icons and FontAwesome icons

### Key Features

- **Date Filtering**: Helper functions for "today" and "next 7 days" filtering
- **Session Mapping**: Transform Firestore documents to UI-friendly format
- **Team Chips**: Multi-select team interface with color coding
- **Time Calculations**: Duration and time difference computations
- **Safe Input Handling**: Sanitization for user-generated content

## User Permissions

Athletes can:

- View all assigned training sessions
- Create new training sessions via calendar
- Track their own performance metrics
- Communicate via team messenger
- Sign up as a coach (role elevation)
- Edit session details they have permission for

Athletes cannot:

- Modify other athletes' performance data
- Delete team sessions created by coaches
- Access administrative features

## Development Guidelines

When extending athlete functionality:

### Code Quality
1. **Authentication**: Always validate user session and role before data operations
2. **Type Safety**: Use TypeScript interfaces for all data structures
3. **Error Handling**: Implement proper error states and loading indicators
4. **Input Validation**: Sanitize all user inputs before storage

### Firebase Integration
5. **Real-time Listeners**: Use real-time listeners for dynamic data
6. **Query Optimization**: Use appropriate filters and limits for Firestore queries
7. **Listener Cleanup**: Always clean up listeners in useEffect return functions
8. **Offline Support**: Handle network disconnections gracefully

### Performance
9. **Pagination**: Consider pagination for large datasets
10. **Memoization**: Use useMemo and useCallback for expensive operations
11. **Component Optimization**: Minimize unnecessary re-renders
12. **Asset Optimization**: Compress images and lazy-load when possible

### UI/UX
13. **UI Consistency**: Follow established color scheme and icon patterns
14. **Responsive Design**: Test on various screen sizes
15. **Accessibility**: Ensure proper contrast ratios and touch targets
16. **Loading States**: Show appropriate loading indicators during async operations

### Testing
17. **Platform Testing**: Test on both iOS and Android platforms
18. **Edge Cases**: Handle empty states, error conditions, and boundary values
19. **Bluetooth Testing**: Test with various BLE devices and connection scenarios
20. **Network Testing**: Test with slow/unstable connections and offline mode

## Integration with Firebase

The Athlete interface integrates with these Firebase collections:

### Firestore Collections
- **`teamSessions`** - View assigned training sessions
- **`teams`** - Team membership and information
- **`authUsers`** - User profile and settings
- **`chats`** - Team communication

### Authentication
- Google OAuth 2.0 via Firebase Authentication
- Secure session management with encrypted storage
- Automatic token refresh

## Bluetooth Sensor Integration

### Supported Devices
Athletes can connect various Bluetooth fitness sensors:

- **Heart Rate Monitors** (HRM)
  - Service UUID: 0x180D
  - Characteristics: Heart Rate Measurement (0x2A37)
  
- **Power Meters**
  - Service UUID: 0x1818
  - Characteristics: Cycling Power Measurement (0x2A63)
  
- **Speed & Cadence Sensors**
  - Service UUID: 0x1816
  - Characteristics: CSC Measurement (0x2A5B)

### Connection Management
- Automatic device discovery and pairing
- Multi-device connection support
- Automatic reconnection on signal loss
- Battery level monitoring

## Performance Tracking Features

### Real-time Metrics
- Heart Rate (BPM)
- Power Output (Watts)
- Speed (km/h)
- Cadence (RPM)
- Distance (km)
- Elapsed Time
- Calories Burned

### Data Visualization
- Route mapping with Google Maps integration
- Performance graphs and charts
- Historical data comparison
- Personal records and achievements

## Related Documentation

- **Main README**: `/project/TrackPeloton/README.md` - Setup and installation guide
- **Hooks Documentation**: `/hooks/README.md` - Custom hooks including Bluetooth integration
- **Coach Side**: `/app/(app)/(app-coach)/README.md` - Coach interface features
- **Examples**: `/_examples/README.md` - Code examples and patterns
- **Firebase Logging**: `/firebase/FIRESTORE_LOGGING.md` - Database performance monitoring

## Troubleshooting

### Common Issues

**Bluetooth Connection Problems**
- Ensure Bluetooth is enabled on device
- Grant location permissions (required for BLE on Android)
- Put sensor in pairing mode before scanning
- Check sensor battery level

**Sessions Not Appearing**
- Verify team membership in Firebase
- Check internet connection
- Ensure proper date range is selected
- Review Firestore security rules

**Performance Issues**
- Clear app cache and restart
- Check for excessive Firestore listeners (use logging)
- Verify network connection quality
- Update to latest app version

---

**Role Access Level**: Athlete  
**Last Updated**: December 2025
