import { mapFSToSessionCard } from '../firestoreMappers';

describe('firestoreMappers', () => {
  describe('mapFSToSessionCard', () => {
    const createMockDoc = (data: Record<string, unknown>, id: string = 'test-id') => {
      return {
        id,
        data: () => data,
      } as any;
    };

    it('should map basic document data', () => {
      const mockDoc = createMockDoc({
        title: 'Test Session',
        description: 'Test Description',
        teamName: 'Test Team',
      });

      const result = mapFSToSessionCard(mockDoc);

      expect(result.id).toBe('test-id');
      expect(result.title).toBe('Test Session');
      expect(result.description).toBe('Test Description');
      expect(result.teamName).toBe('Test Team');
    });

    it('should use default values for missing fields', () => {
      const mockDoc = createMockDoc({});

      const result = mapFSToSessionCard(mockDoc);

      expect(result.title).toBe('Untitled Session');
      expect(result.description).toBe('');
      expect(result.teamName).toBe('');
    });

    it('should handle Firestore Timestamp for startAt', () => {
      const mockDate = new Date('2024-01-15T10:00:00Z');
      const mockDoc = createMockDoc({
        startAt: {
          toDate: () => mockDate,
        },
      });

      const result = mapFSToSessionCard(mockDoc);

      expect(result.time.startTime).toBe(mockDate.toISOString());
    });

    it('should handle Firestore Timestamp for endAt', () => {
      const mockDate = new Date('2024-01-15T12:00:00Z');
      const mockDoc = createMockDoc({
        endAt: {
          toDate: () => mockDate,
        },
      });

      const result = mapFSToSessionCard(mockDoc);

      expect(result.time.endTime).toBe(mockDate.toISOString());
    });

    it('should handle missing timestamps', () => {
      const mockDoc = createMockDoc({
        title: 'Test Session',
      });

      const result = mapFSToSessionCard(mockDoc);

      expect(result.time.startTime).toBe('');
      expect(result.time.endTime).toBe('');
    });

    it('should include eventId in meta', () => {
      const mockDoc = createMockDoc({
        eventId: 'event-123',
      });

      const result = mapFSToSessionCard(mockDoc);

      expect(result.meta?.eventId).toBe('event-123');
    });

    it('should spread additional fields from document data', () => {
      const mockDoc = createMockDoc({
        title: 'Test Session',
        customField: 'custom value',
        anotherField: 42,
      });

      const result = mapFSToSessionCard(mockDoc);

      expect(result).toHaveProperty('customField', 'custom value');
      expect(result).toHaveProperty('anotherField', 42);
    });

    it('should handle complex session with all fields', () => {
      const startDate = new Date('2024-01-15T10:00:00Z');
      const endDate = new Date('2024-01-15T12:00:00Z');
      
      const mockDoc = createMockDoc({
        title: 'Complete Session',
        description: 'Full description',
        teamName: 'Elite Team',
        eventId: 'evt-456',
        startAt: {
          toDate: () => startDate,
        },
        endAt: {
          toDate: () => endDate,
        },
        location: 'Training Center',
        intensity: 'high',
      }, 'session-789');

      const result = mapFSToSessionCard(mockDoc);

      expect(result.id).toBe('session-789');
      expect(result.title).toBe('Complete Session');
      expect(result.description).toBe('Full description');
      expect(result.teamName).toBe('Elite Team');
      expect(result.meta?.eventId).toBe('evt-456');
      expect(result.time.startTime).toBe(startDate.toISOString());
      expect(result.time.endTime).toBe(endDate.toISOString());
      expect(result).toHaveProperty('location', 'Training Center');
      expect(result).toHaveProperty('intensity', 'high');
    });
  });
});
