# Coach Portal

This directory contains the screens and components specific to the Coach user role in the TrackPeloton application.

## Overview

Coaches can use this portal to manage their athletes, create training sessions, assign goals, monitor athlete progress, and provide guidance and feedback.

## Key Features

### Athlete Management
- View all assigned athletes
- Monitor athlete progress and performance
- Track athlete attendance and completion rates
- Send messages and notifications to athletes

### Session Planning
- Create training sessions for individuals or groups
- Assign sessions to specific athletes
- Set session parameters (duration, intensity, exercises)
- Schedule recurring training sessions

### Goal Setting
- Create goals for athletes
- Define measurable targets and milestones
- Track goal completion across all athletes
- Adjust goals based on progress

### Analytics & Reporting
- View aggregate athlete performance data
- Generate progress reports
- Identify trends and areas for improvement
- Export data for external analysis

## Screens

- **`index.tsx`** - Coach home/dashboard screen
  - Overview of all athletes
  - Recent activity summary
  - Quick access to session creation
  
- Additional screens for:
  - Athlete roster and details
  - Session builder and scheduler
  - Goal creation and management
  - Performance analytics dashboard
  - Communication tools

## User Permissions

Coaches can:
- Create and manage training sessions
- Assign goals and sessions to athletes
- View all athlete data and progress
- Modify session templates
- Send notifications to athletes
- Generate reports

Coaches cannot:
- Modify sessions created by other coaches (unless granted permission)
- Access system administrator features
- Delete athlete accounts

## Development Notes

When adding new coach features:
1. Ensure proper role-based access control
2. Validate coach permissions before data modifications
3. Consider bulk operations for managing multiple athletes
4. Optimize queries for large athlete rosters
5. Provide clear feedback for actions affecting multiple athletes
6. Include confirmation dialogs for destructive operations

## Best Practices

- Use batch operations when affecting multiple athletes
- Cache athlete data to improve performance
- Provide filtering and search capabilities for large datasets
- Enable offline mode for session planning
- Ensure real-time updates for athlete progress
