# Coach Side

This directory contains the screens and components specific to the Coach user role in the TrackPeloton application.

## Overview

The Coach Side provides coaches with comprehensive tools to manage training sessions, view team performance, communicate with athletes, and organize team activities. This interface is specifically designed for users with the "coach" role and includes features for team management, session scheduling, performance monitoring, and real-time communication.

### Key Capabilities
- Manage multiple teams simultaneously
- Create and schedule training sessions with detailed information
- Monitor personal and team performance metrics
- Real-time communication with team members
- Calendar-based session organization
- Integration with device calendars and Firebase backend

## Available Screens

### Home (`index.tsx`)

The main dashboard for coaches featuring:

- **Personalized Greeting**: Dynamic greeting messages based on time of day
- **Session Overview**: View and manage all team training sessions
- **Session Filters**: Filter training sessions by:
  - Today's sessions
  - Next 7 days
  - All upcoming sessions
- **Session Cards**: Display training sessions with:
  - Session title and timing
  - Location details
  - Coach notes
  - Team associations
- **Real-time Updates**: Live session data from Firebase Firestore
- **Session Management**: Create, view, and organize training sessions
- **Date-based Organization**: Automatic session grouping by date
- **Team Context**: Sessions organized by team membership

### Calendar (`calendar.tsx`)

Full-featured calendar and session scheduling interface:

- **Monthly Calendar View**:
  - Visual calendar with event markers
  - Date selection and navigation
  - Month-to-month browsing
- **Session Creation & Management**:
  - Create new training sessions for teams
  - Set event title and description
  - Define start and end times with date/time pickers
  - Add location information
  - Automatic duration calculation (minutes)
- **Team Management**:
  - Chip-based team selector with visual colors
  - Multi-team support
  - Team descriptions and metadata
  - Load teams from Firestore in real-time
- **Event Features**:
  - View all events for selected dates
  - Edit existing sessions
  - Device calendar integration (expo-calendar)
  - Conflict detection and time validation
- **Firebase Integration**:
  - Real-time synchronization with `teamSessions` collection
  - Automatic updates across all users
  - Team data from `teams` collection
- **Time Management**:
  - Smart time calculations
  - Duration tracking
  - Date range filtering

### Performance (`performance.tsx`)

Coach performance tracking and analysis:

- **Route Visualization**:
  - Google Maps integration for workout routes
  - Polyline rendering for training paths
  - Interactive map with zoom controls
  - Example route: Nose Creek Loop
- **Performance Analytics**:
  - Average Power output (watts)
  - Distance tracking (kilometers)
  - Elapsed time monitoring
  - Paused time calculation
  - Heart Rate data
  - Cadence measurements (rpm)
  - Calories burned tracking
- **Statistics Dashboard**:
  - Grid layout for key metrics
  - Visual icons for each statistic
  - Real-time data display
- **Personal Tracking**: Coaches can track their own training
- **Date Context**: Current date display for workout sessions

### Messenger (`messenger.tsx`)

Team communication platform:

- **Chat Management**:
  - View all active conversations
  - Create new chat rooms
  - Navigate to individual chats
- **Visual Design**:
  - Avatar system with hash-based color generation
  - Pastel color scheme for user distinction
  - Clean chat list interface
- **Real-time Communication**:
  - Live updates via Firebase Firestore listeners
  - Ordered message queries
  - Timestamp tracking
- **Chat Creation**:
  - Input sanitization (alphanumeric, max 32 chars)
  - Duplicate chat name prevention
  - Case-insensitive name checking
  - Automatic chat room initialization
- **Security Features**:
  - Input validation and sanitization
  - Injection prevention
  - Length restrictions
- **Navigation**:
  - Route-based chat access
  - Tab bar integration
  - Active/inactive color states

### Chat Detail (`chat/[chatId].tsx`)

Individual chat room interface:

- Dynamic routing for specific conversations
- Parameter-based chat ID routing
- Hidden from main tab bar (accessed via messenger)

## Technical Implementation

### Authentication & Authorization

- Firebase Authentication integration
- Role-based access control (coach role)
- Session management via `useSession()` context
- No explicit coach verification in layout (accessible to all coaches)

### Data Architecture

- **Firebase Firestore Collections**:
  - `teamSessions`: Training session documents with timestamps
  - `teams`: Team metadata (name, color, description)
  - `chats`: Conversation threads and messages
- **Real-time Data**:
  - `onSnapshot` listeners for live updates
  - Ordered queries for chronological data
  - Filtered queries for team-specific content
- **Data Mapping**: Transform Firestore documents to component props

### Navigation Structure

- Tab-based navigation with 4 main tabs:
  1. Home - Session overview
  2. Calendar - Session scheduling
  3. Performance - Personal metrics
  4. Messenger - Team communication
- Dynamic routes for chat details
- Haptic feedback on interactions
- Platform-specific UI (iOS blur effects)

### UI/UX Features

- **Color Scheme**:
  - Active color: `#4b7b7c` (light) / `#fdf5c3` (dark)
  - Inactive color: `#0000007c` (light) / `#ffffff7a` (dark)
- **Icons**: FontAwesome and Material Community Icons
- **Responsive Design**: Adapts to different screen sizes
- **Theme Support**: Light and dark mode compatibility
- **Gesture Handling**: Gesture handler root view for smooth interactions

### Key Technical Features

- **Time Utilities**:
  - Date filtering (isToday, isNext7Days)
  - Date formatting (toLocalYmd)
  - Duration calculations
  - Timestamp conversions
- **Team Selection**: Multi-select chip interface with visual feedback
- **Session Mapping**: Firestore document transformation to UI models
- **Safe Data Handling**: Null checks and default values
- **Error States**: Loading indicators and error handling

## User Permissions

Coaches can:

- Create and manage training sessions for their teams
- View all team sessions and schedules
- Track personal performance metrics
- Communicate with team members via messenger
- Create new chat rooms
- Edit session details (title, time, location, notes)
- Assign sessions to specific teams
- View team rosters and information

Coaches cannot:

- Modify sessions from teams they don't manage (unless granted permission)
- Access administrative system settings
- Delete user accounts
- Override permissions set by system administrators

## Development Guidelines

When extending coach functionality:

### Code Quality

1. **Type Safety**: Use TypeScript interfaces for all data structures
2. **Error Handling**: Implement comprehensive try-catch blocks
3. **Loading States**: Show loading indicators during async operations
4. **Null Safety**: Check for undefined/null before accessing nested properties

### Firebase Integration

5. **Real-time Listeners**: Use `onSnapshot` for live data updates
6. **Query Optimization**: Limit results and use indexes
7. **Batch Operations**: Use batch writes for multiple updates
8. **Offline Support**: Handle disconnection scenarios

### UI/UX Considerations

9. **Responsive Design**: Test on various screen sizes
10. **Accessibility**: Ensure proper contrast and touch targets
11. **Feedback**: Provide visual feedback for user actions
12. **Performance**: Optimize re-renders and data fetching

### Security

13. **Input Validation**: Sanitize all user inputs
14. **Role Verification**: Validate coach permissions
15. **Data Privacy**: Respect user data boundaries
16. **Injection Prevention**: Escape special characters

### Testing

17. **Platform Testing**: Test on both iOS and Android
18. **Edge Cases**: Handle empty states and error conditions
19. **Time Zones**: Consider different time zone scenarios
20. **Team Switching**: Test multi-team functionality

## Integration with Firebase

The Coach interface relies heavily on Firebase services:

### Firestore Collections Used
- **`teamSessions`** - Training session documents
  - Fields: title, startAt, endAt, location, coachNote, teamId, createdBy
  - Indexed by: teamId, startAt, createdBy
- **`teams`** - Team information
  - Fields: name, color, description, members, coaches
- **`chats`** - Conversation threads
  - Fields: name, participants, messages, updatedAt
- **`authUsers`** - User profile information
  - Fields: uid, role, email, displayName, teams

### Real-time Listeners
The Coach interface uses Firestore listeners for:
- Automatic session updates when changes occur
- Live team roster changes
- Real-time chat message delivery
- Instant notification of new team members

## Performance Considerations

### Optimization Techniques
1. **Query Filtering**: Use date ranges and team filters to limit data fetched
2. **Listener Management**: Always clean up listeners in useEffect return functions
3. **Memoization**: Use useMemo for expensive calculations (sorting, filtering)
4. **Batch Operations**: Group multiple Firestore writes when possible
5. **Index Usage**: Ensure composite indexes exist for complex queries

### Monitoring
- Use the Firestore call logging feature (see `/firebase/FIRESTORE_LOGGING.md`)
- Monitor with React DevTools Profiler for component performance
- Check Sentry for production errors and performance metrics

## Related Documentation

- **Main README**: `/project/TrackPeloton/README.md` - Setup and installation
- **Hooks Documentation**: `/hooks/README.md` - Custom React hooks used throughout
- **Firebase Logging**: `/firebase/FIRESTORE_LOGGING.md` - Database performance monitoring
- **Athlete Side**: `/app/(app)/(app-athlete)/README.md` - Compare with athlete features
- **Examples**: `/_examples/README.md` - Code patterns and best practices

---

**Role Access Level**: Coach  
**Last Updated**: December 8, 2025
