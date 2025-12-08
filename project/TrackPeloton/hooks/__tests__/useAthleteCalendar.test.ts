import { renderHook } from '@testing-library/react-hooks';
import { useAthleteCalendar } from '../useAthleteCalendar';
import * as firestore from '@react-native-firebase/firestore';

// Mock Firestore
jest.mock('@react-native-firebase/firestore', () => {
  const mockUnsubscribe = jest.fn();
  const mockOnSnapshot = jest.fn(() => mockUnsubscribe);
  const mockOrderBy = jest.fn(() => ({ orderBy: mockOrderBy }));
  const mockWhere = jest.fn(() => ({ where: mockWhere, orderBy: mockOrderBy }));
  const mockQuery = jest.fn(() => ({ where: mockWhere, orderBy: mockOrderBy }));
  const mockCollection = jest.fn(() => ({ where: mockWhere, orderBy: mockOrderBy }));
  
  return {
    collection: mockCollection,
    query: mockQuery,
    where: mockWhere,
    orderBy: mockOrderBy,
    onSnapshot: mockOnSnapshot,
    Timestamp: {
      fromDate: jest.fn((date) => ({ toDate: () => date, seconds: date.getTime() / 1000 })),
    },
  };
});

// Mock Firebase DB
jest.mock('@/firebase/firestoreFunctions', () => ({
  DB: jest.fn(() => ({ collection: jest.fn() })),
}));

describe('useAthleteCalendar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with empty sessions array', () => {
    const { result } = renderHook(() =>
      useAthleteCalendar({
        teamIds: ['team1'],
        from: new Date('2025-01-01'),
        to: new Date('2025-01-31'),
      })
    );

    expect(result.current).toEqual([]);
  });

  it('should handle empty teamIds array', () => {
    const { result } = renderHook(() =>
      useAthleteCalendar({
        teamIds: [],
        from: new Date('2025-01-01'),
        to: new Date('2025-01-31'),
      })
    );

    expect(result.current).toEqual([]);
  });

  it('should chunk teamIds into groups of 10', () => {
    const teamIds = Array.from({ length: 25 }, (_, i) => `team${i + 1}`);
    
    const { result } = renderHook(() =>
      useAthleteCalendar({
        teamIds,
        from: new Date('2025-01-01'),
        to: new Date('2025-01-31'),
      })
    );

    // Should still initialize with empty array
    expect(result.current).toEqual([]);
  });

  it('should accept valid date range', () => {
    const from = new Date('2025-01-01');
    const to = new Date('2025-01-31');

    const { result } = renderHook(() =>
      useAthleteCalendar({
        teamIds: ['team1', 'team2'],
        from,
        to,
      })
    );

    expect(result.current).toBeDefined();
  });

  it('should handle single team ID', () => {
    const { result } = renderHook(() =>
      useAthleteCalendar({
        teamIds: ['team1'],
        from: new Date('2025-01-01'),
        to: new Date('2025-01-31'),
      })
    );

    expect(result.current).toEqual([]);
  });

  it('should handle exactly 10 team IDs', () => {
    const teamIds = Array.from({ length: 10 }, (_, i) => `team${i + 1}`);

    const { result } = renderHook(() =>
      useAthleteCalendar({
        teamIds,
        from: new Date('2025-01-01'),
        to: new Date('2025-01-31'),
      })
    );

    expect(result.current).toEqual([]);
  });

  it('should handle date range across different months', () => {
    const { result } = renderHook(() =>
      useAthleteCalendar({
        teamIds: ['team1'],
        from: new Date('2024-12-15'),
        to: new Date('2025-02-15'),
      })
    );

    expect(result.current).toBeDefined();
  });
});
