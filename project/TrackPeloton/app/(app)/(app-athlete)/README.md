# Athlete Portal

This directory contains the screens and components specific to the Athlete user role in the TrackPeloton application.

## Overview

Athletes can use this portal to track their fitness goals, view assigned training sessions from coaches, log workout progress, and monitor their performance over time.

## Key Features

### Goal Tracking
- View all active fitness goals
- Set personal goals and targets
- Track progress toward goal completion
- Receive notifications and reminders for goals

### Session Management
- View training sessions assigned by coaches
- Log workout completions
- Edit session details and notes
- Mark sessions as complete

### Performance Monitoring
- View historical workout data
- Track performance metrics over time
- Visualize progress with charts and statistics

## Screens

- **`index.tsx`** - Athlete home/dashboard screen
  - Displays active goals
  - Shows upcoming training sessions
  - Provides quick access to key features
  
- Additional screens for:
  - Goal creation and management
  - Session details and logging
  - Performance analytics
  - Profile settings

## User Permissions

Athletes can:
- Create and modify their own goals
- View and complete assigned sessions
- Edit their own session logs and notes
- View their performance data
- Update their profile information

Athletes cannot:
- Create sessions for other athletes
- Access coach-specific features
- Modify other athletes' data

## Development Notes

When adding new athlete features:
1. Ensure proper authentication checks
2. Validate athlete role before allowing access
3. Follow the existing UI/UX patterns
4. Test on multiple screen sizes
5. Consider offline functionality where applicable
