/**
 * Application route constants
 * Centralized route definitions to avoid hardcoded paths throughout the app
 */

export const ROUTES = {
  APP: {
    ATHLETE: {
      HOME: '/(app)/(app-athlete)/home',
    },
    COACH: {
      HOME: '/(app)/(app-coach)/home',
    },
    USER_PROFILE: '/(app)/user-profile',
    ATHLETE_MANAGER: '/(app)/athlete-manager',
  },
} as const;
