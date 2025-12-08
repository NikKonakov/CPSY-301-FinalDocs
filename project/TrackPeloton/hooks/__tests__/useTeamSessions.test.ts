import { renderHook } from '@testing-library/react-hooks';
import { useTeamSessionsFeed, useFocusDateBySessionId, useUpcomingSessionsForTeams } from '../useTeamSessions';

// Mock Firestore functions
jest.mock('@/firebase/firestoreFunctions', () => ({
  listenToCollection: jest.fn((onUpdate, collectionName, queryRef) => {
    // Return unsubscribe function
    return jest.fn();
  }),
  getDocument: jest.fn(() => Promise.resolve(null)),
  DB: jest.fn(),
}));

// Mock Firestore
jest.mock('@react-native-firebase/firestore', () => ({
  collection: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  Timestamp: {
    fromDate: jest.fn((date) => ({ toDate: () => date, seconds: date.getTime() / 1000 })),
  },
}));

// Suppress console.log in tests
const originalLog = console.log;
beforeAll(() => {
  console.log = jest.fn();
});

afterAll(() => {
  console.log = originalLog;
});

describe('useTeamSessions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('useTeamSessionsFeed', () => {
    it('should initialize with loading state and empty sessions', () => {
      const { result } = renderHook(() =>
        useTeamSessionsFeed({
          teamId: 'team1',
          dateFrom: new Date('2025-01-01'),
          dateTo: new Date('2025-01-31'),
        })
      );

      expect(result.current.loading).toBe(true);
      expect(result.current.sessions).toEqual([]);
      expect(result.current.error).toBeNull();
    });

    it('should handle different date ranges', () => {
      const { result } = renderHook(() =>
        useTeamSessionsFeed({
          teamId: 'team1',
          dateFrom: new Date('2024-06-01'),
          dateTo: new Date('2024-12-31'),
        })
      );

      expect(result.current).toBeDefined();
      expect(result.current.sessions).toEqual([]);
    });

    it('should handle teamId changes', () => {
      const { result, rerender } = renderHook(
        ({ teamId }) =>
          useTeamSessionsFeed({
            teamId,
            dateFrom: new Date('2025-01-01'),
            dateTo: new Date('2025-01-31'),
          }),
        { initialProps: { teamId: 'team1' } }
      );

      expect(result.current.loading).toBe(true);

      rerender({ teamId: 'team2' });

      expect(result.current).toBeDefined();
    });

    it('should handle date range updates', () => {
      const { result, rerender } = renderHook(
        ({ dateFrom, dateTo }) =>
          useTeamSessionsFeed({
            teamId: 'team1',
            dateFrom,
            dateTo,
          }),
        {
          initialProps: {
            dateFrom: new Date('2025-01-01'),
            dateTo: new Date('2025-01-31'),
          },
        }
      );

      rerender({
        dateFrom: new Date('2025-02-01'),
        dateTo: new Date('2025-02-28'),
      });

      expect(result.current).toBeDefined();
    });

    it('should return sessions array', () => {
      const { result } = renderHook(() =>
        useTeamSessionsFeed({
          teamId: 'team1',
          dateFrom: new Date('2025-01-01'),
          dateTo: new Date('2025-01-31'),
        })
      );

      expect(Array.isArray(result.current.sessions)).toBe(true);
    });

    it('should return loading boolean', () => {
      const { result } = renderHook(() =>
        useTeamSessionsFeed({
          teamId: 'team1',
          dateFrom: new Date('2025-01-01'),
          dateTo: new Date('2025-01-31'),
        })
      );

      expect(typeof result.current.loading).toBe('boolean');
    });

    it('should return error state', () => {
      const { result } = renderHook(() =>
        useTeamSessionsFeed({
          teamId: 'team1',
          dateFrom: new Date('2025-01-01'),
          dateTo: new Date('2025-01-31'),
        })
      );

      expect(result.current.error).toBeNull();
    });
  });

  describe('useFocusDateBySessionId', () => {
    it('should not return a value (side-effect only hook)', () => {
      const { result } = renderHook(() => useFocusDateBySessionId('session1'));

      expect(result.current).toBeUndefined();
    });

    it('should handle empty session ID', () => {
      const { result } = renderHook(() => useFocusDateBySessionId(''));

      expect(result.current).toBeUndefined();
    });

    it('should handle valid session ID', () => {
      const { result } = renderHook(() => useFocusDateBySessionId('session123'));

      expect(result.current).toBeUndefined();
    });

    it('should handle session ID changes', () => {
      const { result, rerender } = renderHook(
        ({ sessionId }) => useFocusDateBySessionId(sessionId),
        { initialProps: { sessionId: 'session1' } }
      );

      expect(result.current).toBeUndefined();

      rerender({ sessionId: 'session2' });

      expect(result.current).toBeUndefined();
    });

    it('should accept optional onResolve callback', () => {
      const onResolve = jest.fn();
      const { result } = renderHook(() => useFocusDateBySessionId('session1', onResolve));

      expect(result.current).toBeUndefined();
    });
  });

  describe('useUpcomingSessionsForTeams', () => {
    it('should initialize with loading state and empty sessions', () => {
      const { result } = renderHook(() =>
        useUpcomingSessionsForTeams({ teamIds: ['team1', 'team2'] })
      );

      expect(result.current.loading).toBe(true);
      expect(result.current.sessions).toEqual([]);
      expect(result.current.error).toBeNull();
    });

    it('should handle empty teams array', () => {
      const { result } = renderHook(() => useUpcomingSessionsForTeams({ teamIds: [] }));

      expect(result.current).toBeDefined();
      expect(result.current.sessions).toEqual([]);
    });

    it('should handle single team', () => {
      const { result } = renderHook(() => useUpcomingSessionsForTeams({ teamIds: ['team1'] }));

      expect(result.current.sessions).toEqual([]);
    });

    it('should handle multiple teams', () => {
      const { result } = renderHook(() =>
        useUpcomingSessionsForTeams({ teamIds: ['team1', 'team2', 'team3'] })
      );

      expect(result.current.sessions).toEqual([]);
    });

    it('should handle large number of teams (chunking)', () => {
      const teamIds = Array.from({ length: 25 }, (_, i) => `team${i + 1}`);
      const { result } = renderHook(() => useUpcomingSessionsForTeams({ teamIds }));

      expect(result.current.sessions).toEqual([]);
    });

    it('should handle team list updates', () => {
      const { result, rerender } = renderHook(
        ({ teamIds }) => useUpcomingSessionsForTeams({ teamIds }),
        { initialProps: { teamIds: ['team1'] } }
      );

      expect(result.current.sessions).toEqual([]);

      rerender({ teamIds: ['team1', 'team2'] });

      expect(result.current.sessions).toEqual([]);
    });

    it('should return sessions array', () => {
      const { result } = renderHook(() => useUpcomingSessionsForTeams({ teamIds: ['team1'] }));

      expect(Array.isArray(result.current.sessions)).toBe(true);
    });

    it('should return loading boolean', () => {
      const { result } = renderHook(() => useUpcomingSessionsForTeams({ teamIds: ['team1'] }));

      expect(typeof result.current.loading).toBe('boolean');
    });

    it('should return error state', () => {
      const { result } = renderHook(() => useUpcomingSessionsForTeams({ teamIds: ['team1'] }));

      expect(result.current.error).toBeNull();
    });
  });
});
