import { mapDataToSessionCard } from '../firestoreHelpers';

describe('firestoreHelpers', () => {
  describe('mapDataToSessionCard', () => {
    it('should map basic data to session card', () => {
      const data = {
        title: 'Morning Run',
        location: 'Central Park',
      };

      const result = mapDataToSessionCard(data);

      expect(result.cardTitle).toBe('Morning Run');
      expect(result.location.locationName).toBe('Central Park');
    });

    it('should use default empty string for missing title', () => {
      const data = {};

      const result = mapDataToSessionCard(data);

      expect(result.cardTitle).toBe('');
    });

    it('should handle Firestore timestamp conversion for startAt', () => {
      const mockDate = new Date('2024-01-15T10:00:00Z');
      const data = {
        startAt: {
          toDate: () => mockDate,
        },
      };

      const result = mapDataToSessionCard(data);

      expect(result.time.startTime).toEqual(mockDate);
    });

    it('should handle Firestore timestamp conversion for endAt', () => {
      const mockDate = new Date('2024-01-15T12:00:00Z');
      const data = {
        endAt: {
          toDate: () => mockDate,
        },
      };

      const result = mapDataToSessionCard(data);

      expect(result.time.endTime).toEqual(mockDate);
    });

    it('should handle Date objects for startAt', () => {
      const mockDate = new Date('2024-01-15T10:00:00Z');
      const data = {
        startAt: mockDate,
      };

      const result = mapDataToSessionCard(data);

      expect(result.time.startTime).toEqual(mockDate);
    });

    it('should use current date as default when timestamps are missing', () => {
      const data = {
        title: 'Test Session',
      };

      const result = mapDataToSessionCard(data);

      expect(result.time.startTime).toBeInstanceOf(Date);
      expect(result.time.endTime).toBeInstanceOf(Date);
    });

    it('should extract ID from different sources', () => {
      const data1 = { id: 'direct-id' };
      expect(mapDataToSessionCard(data1).id).toBe('direct-id');

      const data2 = { doc: { id: 'doc-id' } };
      expect(mapDataToSessionCard(data2).id).toBe('doc-id');

      const data3 = { ref: { id: 'ref-id' } };
      expect(mapDataToSessionCard(data3).id).toBe('ref-id');
    });

    it('should handle location as string', () => {
      const data = {
        location: 'Stadium',
      };

      const result = mapDataToSessionCard(data);

      expect(result.location.locationName).toBe('Stadium');
      expect(result.location.latitude).toBe(0);
      expect(result.location.longitude).toBe(0);
    });

    it('should use empty location when not provided', () => {
      const data = {
        title: 'Test',
      };

      const result = mapDataToSessionCard(data);

      expect(result.location.locationName).toBe('');
      expect(result.location.latitude).toBe(0);
      expect(result.location.longitude).toBe(0);
    });

    it('should include coach note', () => {
      const data = {
        coachNote: 'Great job today!',
      };

      const result = mapDataToSessionCard(data);

      expect(result.coachNote).toBe('Great job today!');
    });

    it('should use empty string for missing coach note', () => {
      const data = {};

      const result = mapDataToSessionCard(data);

      expect(result.coachNote).toBe('');
    });

    it('should set default values for required fields', () => {
      const data = {};

      const result = mapDataToSessionCard(data);

      expect(result.timeFormat).toBe(24);
      expect(result.permissionLevel).toBe(3);
      expect(result.isTracking).toBe(false);
    });

    it('should include team information', () => {
      const data = {
        teamName: 'Elite Squad',
        teamColor: '#FF0000',
      };

      const result = mapDataToSessionCard(data);

      expect(result.teamName).toBe('Elite Squad');
      expect(result.teamColor).toBe('#FF0000');
    });

    it('should fallback to color if teamColor is not provided', () => {
      const data = {
        color: '#00FF00',
      };

      const result = mapDataToSessionCard(data);

      expect(result.teamColor).toBe('#00FF00');
    });

    it('should extract eventId from meta', () => {
      const data = {
        meta: {
          eventId: 'event-123',
        },
      };

      const result = mapDataToSessionCard(data);

      expect(result.meta.eventId).toBe('event-123');
    });

    it('should fallback to top-level eventId', () => {
      const data = {
        eventId: 'event-456',
      };

      const result = mapDataToSessionCard(data);

      expect(result.meta.eventId).toBe('event-456');
    });

    it('should prefer meta.eventId over top-level eventId', () => {
      const data = {
        eventId: 'event-top',
        meta: {
          eventId: 'event-meta',
        },
      };

      const result = mapDataToSessionCard(data);

      expect(result.meta.eventId).toBe('event-meta');
    });

    it('should handle complete session data', () => {
      const startDate = new Date('2024-01-15T10:00:00Z');
      const endDate = new Date('2024-01-15T11:30:00Z');
      
      const data = {
        id: 'session-789',
        title: 'Interval Training',
        location: 'Track Stadium',
        coachNote: 'Focus on form',
        teamName: 'Varsity Team',
        teamColor: '#0000FF',
        startAt: {
          toDate: () => startDate,
        },
        endAt: {
          toDate: () => endDate,
        },
        meta: {
          eventId: 'evt-999',
        },
      };

      const result = mapDataToSessionCard(data);

      expect(result.id).toBe('session-789');
      expect(result.cardTitle).toBe('Interval Training');
      expect(result.location.locationName).toBe('Track Stadium');
      expect(result.coachNote).toBe('Focus on form');
      expect(result.teamName).toBe('Varsity Team');
      expect(result.teamColor).toBe('#0000FF');
      expect(result.time.startTime).toEqual(startDate);
      expect(result.time.endTime).toEqual(endDate);
      expect(result.meta.eventId).toBe('evt-999');
      expect(result.timeFormat).toBe(24);
      expect(result.permissionLevel).toBe(3);
      expect(result.isTracking).toBe(false);
    });
  });
});
