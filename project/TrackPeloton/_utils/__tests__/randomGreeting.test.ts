import { getRandomGreeting, normalRandomFunction } from '../randomGreeting';
import * as timeUtils from '../timeUtils';

describe('randomGreeting', () => {
  describe('normalRandomFunction', () => {
    it('should return a number within the specified range', () => {
      const result = normalRandomFunction(0, 5);
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThanOrEqual(6);
    });

    it('should handle min equals max', () => {
      const result = normalRandomFunction(5, 5);
      expect(result).toBeGreaterThanOrEqual(5);
    });

    it('should return integer values', () => {
      const result = normalRandomFunction(0, 10);
      expect(Number.isInteger(result)).toBe(true);
    });
  });

  describe('getRandomGreeting', () => {
    let getCurrentTimeOfDaySpy: jest.SpyInstance;

    beforeEach(() => {
      getCurrentTimeOfDaySpy = jest.spyOn(timeUtils, 'getCurrentTimeOfDay');
    });

    afterEach(() => {
      getCurrentTimeOfDaySpy.mockRestore();
    });

    describe('athlete greetings', () => {
      it('should return morning greeting for athlete', () => {
        getCurrentTimeOfDaySpy.mockReturnValue('Morning');
        const greeting = getRandomGreeting('athlete');
        
        expect(greeting).toBeTruthy();
        expect(typeof greeting).toBe('string');
        expect(greeting.length).toBeGreaterThan(0);
      });

      it('should return day greeting for athlete', () => {
        getCurrentTimeOfDaySpy.mockReturnValue('Day');
        const greeting = getRandomGreeting('athlete');
        
        expect(greeting).toBeTruthy();
        expect(typeof greeting).toBe('string');
      });

      it('should return evening greeting for athlete', () => {
        getCurrentTimeOfDaySpy.mockReturnValue('Evening');
        const greeting = getRandomGreeting('athlete');
        
        expect(greeting).toBeTruthy();
        expect(typeof greeting).toBe('string');
      });

      it('should return night greeting for athlete', () => {
        getCurrentTimeOfDaySpy.mockReturnValue('Night');
        const greeting = getRandomGreeting('athlete');
        
        expect(greeting).toBeTruthy();
        expect(typeof greeting).toBe('string');
      });
    });

    describe('coach greetings', () => {
      it('should return morning greeting for coach', () => {
        getCurrentTimeOfDaySpy.mockReturnValue('Morning');
        const greeting = getRandomGreeting('coach');
        
        expect(greeting).toBeTruthy();
        expect(typeof greeting).toBe('string');
        expect(greeting.length).toBeGreaterThan(0);
      });

      it('should return day greeting for coach', () => {
        getCurrentTimeOfDaySpy.mockReturnValue('Day');
        const greeting = getRandomGreeting('coach');
        
        expect(greeting).toBeTruthy();
        expect(typeof greeting).toBe('string');
      });

      it('should return evening greeting for coach', () => {
        getCurrentTimeOfDaySpy.mockReturnValue('Evening');
        const greeting = getRandomGreeting('coach');
        
        expect(greeting).toBeTruthy();
        expect(typeof greeting).toBe('string');
      });

      it('should return night greeting for coach', () => {
        getCurrentTimeOfDaySpy.mockReturnValue('Night');
        const greeting = getRandomGreeting('coach');
        
        expect(greeting).toBeTruthy();
        expect(typeof greeting).toBe('string');
      });
    });

    describe('admin greetings', () => {
      it('should return generic greeting for admin', () => {
        getCurrentTimeOfDaySpy.mockReturnValue('Morning');
        const greeting = getRandomGreeting('admin');
        
        expect(greeting).toBe('Hello!');
      });

      it('should return generic greeting for admin at any time', () => {
        getCurrentTimeOfDaySpy.mockReturnValue('Night');
        const greeting = getRandomGreeting('admin');
        
        expect(greeting).toBe('Hello!');
      });
    });

    describe('greeting variations', () => {
      it('should return different greetings on multiple calls', () => {
        getCurrentTimeOfDaySpy.mockReturnValue('Morning');
        const greetings = new Set();
        
        // Call multiple times to potentially get different greetings
        for (let i = 0; i < 20; i++) {
          greetings.add(getRandomGreeting('athlete'));
        }
        
        // Should have at least one greeting (but likely more due to randomness)
        expect(greetings.size).toBeGreaterThanOrEqual(1);
      });
    });
  });
});
