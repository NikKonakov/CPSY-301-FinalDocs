/**
 * Sentry Error Reporting Examples
 *
 * This file demonstrates different ways to send errors to Sentry
 */

import * as Sentry from '@sentry/react-native';

// ============================================
// 1. CAPTURE EXCEPTIONS
// ============================================

// Simple exception
export const captureSimpleException = () => {
  try {
    // Some code that might throw
    throw new Error('Something went wrong!');
  } catch (error) {
    Sentry.captureException(error);
  }
};

// Exception with context
export const captureExceptionWithContext = () => {
  try {
    throw new Error('User action failed');
  } catch (error) {
    Sentry.captureException(error, {
      tags: {
        section: 'user-profile',
        action: 'update',
      },
      extra: {
        userId: 'user123',
        attemptCount: 3,
      },
      level: 'error', // or "fatal", "warning", "info", "debug"
    });
  }
};

// ============================================
// 2. CAPTURE MESSAGES
// ============================================

// Simple message
export const captureSimpleMessage = () => {
  Sentry.captureMessage('User clicked the button', 'info');
};

// Message with context
export const captureMessageWithContext = () => {
  Sentry.captureMessage('Payment processed', {
    level: 'info',
    tags: {
      feature: 'payments',
      environment: 'production',
    },
    extra: {
      amount: 99.99,
      currency: 'USD',
      transactionId: 'txn_123',
    },
  });
};

// ============================================
// 3. SET USER CONTEXT
// ============================================

export const setUserContext = (user: {
  id: string;
  email?: string;
  name?: string;
  role?: string;
}) => {
  Sentry.setUser({
    id: user.id,
    email: user.email,
    username: user.name,
    role: user.role,
  });
};

// Clear user context (e.g., on logout)
export const clearUserContext = () => {
  Sentry.setUser(null);
};

// ============================================
// 4. ADD BREADCRUMBS (Navigation Trail)
// ============================================

export const addBreadcrumb = (message: string, category: string) => {
  Sentry.addBreadcrumb({
    message: message,
    category: category,
    level: 'info',
    timestamp: Date.now() / 1000,
  });
};

// Navigation breadcrumb
export const trackNavigation = (screenName: string) => {
  Sentry.addBreadcrumb({
    message: `Navigated to ${screenName}`,
    category: 'navigation',
    level: 'info',
  });
};

// User action breadcrumb
export const trackUserAction = (
  action: string,
  data?: Record<string, unknown>
) => {
  Sentry.addBreadcrumb({
    message: action,
    category: 'user-action',
    level: 'info',
    data: data,
  });
};

// ============================================
// 5. SET CUSTOM TAGS
// ============================================

export const setCustomTags = () => {
  Sentry.setTag('feature', 'live-tracking');
  Sentry.setTag('user_role', 'coach');
};

// ============================================
// 6. SET EXTRA CONTEXT
// ============================================

export const setExtraContext = (key: string, value: unknown) => {
  Sentry.setContext(key, value);
};

export const setSessionContext = (sessionData: Record<string, unknown>) => {
  Sentry.setContext('session', {
    id: sessionData.id,
    duration: sessionData.duration,
    type: sessionData.type,
  });
};

// ============================================
// 7. PERFORMANCE MONITORING
// ============================================

export const trackPerformance = async () => {
  // Use startSpan for performance tracking (updated API)
  return await Sentry.startSpan(
    {
      name: 'Load User Profile',
      op: 'http.request',
    },
    async () => {
      try {
        // Your async operation with nested span
        await Sentry.startSpan(
          {
            name: 'Fetch user data from Firestore',
            op: 'db.query',
          },
          async () => {
            // Simulate async work
            await new Promise((resolve) => setTimeout(resolve, 1000));
          }
        );
      } catch (error) {
        Sentry.captureException(error);
        throw error;
      }
    }
  );
};

// ============================================
// 8. MANUAL ERROR BOUNDARY
// ============================================

export const wrapWithErrorHandling = async (fn: () => Promise<any>) => {
  try {
    return await fn();
  } catch (error) {
    Sentry.captureException(error, {
      level: 'error',
      tags: {
        handled: 'true',
      },
    });
    throw error; // Re-throw if you want calling code to handle it
  }
};

// ============================================
// 9. NETWORK ERROR TRACKING
// ============================================

export const trackNetworkError = (url: string, error: Error) => {
  Sentry.captureException(error, {
    tags: {
      type: 'network',
      url: url,
    },
    extra: {
      endpoint: url,
      statusCode: error.statusCode,
      responseTime: error.responseTime,
    },
  });
};

// ============================================
// 10. REAL-WORLD USAGE EXAMPLES
// ============================================

// Example: Track Firebase Auth Error
export const trackAuthError = (error: Error, action: string) => {
  Sentry.captureException(error, {
    tags: {
      feature: 'authentication',
      action: action, // "sign-in", "sign-up", "sign-out"
    },
    extra: {
      errorCode: error.code,
      errorMessage: error.message,
    },
    level: 'error',
  });
};

// Example: Track Firestore Error
export const trackFirestoreError = (
  error: Error,
  collection: string,
  operation: string
) => {
  Sentry.captureException(error, {
    tags: {
      feature: 'firestore',
      collection: collection,
      operation: operation, // "read", "write", "delete"
    },
    extra: {
      errorCode: error.code,
      errorMessage: error.message,
    },
  });
};

// Example: Track Location Permission Error
export const trackLocationError = (error: Error) => {
  Sentry.captureMessage('Location permission denied', {
    level: 'warning',
    tags: {
      feature: 'location',
      permission: 'denied',
    },
    extra: {
      error: error,
    },
  });
};

// Example: Track App Lifecycle Events
export const trackAppEvent = (
  event: string,
  data?: Record<string, unknown>
) => {
  Sentry.addBreadcrumb({
    message: event,
    category: 'app-lifecycle',
    level: 'info',
    data: data,
  });
};

// ============================================
// 11. TEST SENTRY (Use this to verify setup)
// ============================================

export const testSentrySetup = () => {
  // This will throw an error that Sentry will catch
  Sentry.captureMessage('🧪 Test message from TrackPeloton', 'info');

  // Capture a test exception
  try {
    throw new Error('🧪 Test error from TrackPeloton');
  } catch (error) {
    Sentry.captureException(error, {
      tags: {
        test: 'true',
      },
    });
  }

  console.log('✅ Sentry test errors sent! Check your Sentry dashboard.');
};
