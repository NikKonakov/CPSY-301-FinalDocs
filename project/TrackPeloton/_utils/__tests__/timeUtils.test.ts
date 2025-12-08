import {
  getCurrentTimeOfDay,
  getCurrentTimeOfDayAMbool,
  getCurrentTimeOfDayAMString,
  toLocalYmd,
  parseYmd,
  weekdayName,
  firstDayOfMonth,
  lastDayOfMonth,
  startOfDayYmd,
  endOfDayYmd,
  timeConverter,
} from '../timeUtils';

describe('timeUtils', () => {
  describe('getCurrentTimeOfDay', () => {
    it('should return "Morning" for hours 6-11', () => {
      const originalHours = Date.prototype.getHours;
      Date.prototype.getHours = jest.fn(() => 9);

      expect(getCurrentTimeOfDay()).toBe('Morning');

      Date.prototype.getHours = originalHours;
    });

    it('should return "Day" for hours 12-17', () => {
      const originalHours = Date.prototype.getHours;
      Date.prototype.getHours = jest.fn(() => 15);

      expect(getCurrentTimeOfDay()).toBe('Day');

      Date.prototype.getHours = originalHours;
    });

    it('should return "Evening" for hours 18-20', () => {
      const originalHours = Date.prototype.getHours;
      Date.prototype.getHours = jest.fn(() => 19);

      expect(getCurrentTimeOfDay()).toBe('Evening');

      Date.prototype.getHours = originalHours;
    });

    it('should return "Night" for hours 21-5', () => {
      const originalHours = Date.prototype.getHours;
      Date.prototype.getHours = jest.fn(() => 23);

      expect(getCurrentTimeOfDay()).toBe('Night');

      Date.prototype.getHours = originalHours;
    });
  });

  describe('getCurrentTimeOfDayAMbool', () => {
    it('should return true for AM hours (0-11)', () => {
      const morningTime = new Date('2024-01-15T09:00:00');
      expect(getCurrentTimeOfDayAMbool(morningTime)).toBe(true);
    });

    it('should return false for PM hours (12-23)', () => {
      const afternoonTime = new Date('2024-01-15T15:00:00');
      expect(getCurrentTimeOfDayAMbool(afternoonTime)).toBe(false);
    });

    it('should return true for midnight (0:00)', () => {
      const midnight = new Date('2024-01-15T00:00:00');
      expect(getCurrentTimeOfDayAMbool(midnight)).toBe(true);
    });

    it('should return false for noon (12:00)', () => {
      const noon = new Date('2024-01-15T12:00:00');
      expect(getCurrentTimeOfDayAMbool(noon)).toBe(false);
    });
  });

  describe('getCurrentTimeOfDayAMString', () => {
    it('should return "AM" for morning hours', () => {
      const morningTime = new Date('2024-01-15T09:00:00');
      expect(getCurrentTimeOfDayAMString(morningTime)).toBe('AM');
    });

    it('should return "PM" for afternoon/evening hours', () => {
      const afternoonTime = new Date('2024-01-15T15:00:00');
      expect(getCurrentTimeOfDayAMString(afternoonTime)).toBe('PM');
    });

    it('should return "AM" for midnight', () => {
      const midnight = new Date('2024-01-15T00:00:00');
      expect(getCurrentTimeOfDayAMString(midnight)).toBe('AM');
    });

    it('should return "PM" for noon', () => {
      const noon = new Date('2024-01-15T12:00:00');
      expect(getCurrentTimeOfDayAMString(noon)).toBe('PM');
    });
  });

  describe('toLocalYmd', () => {
    it('should convert date to YYYY-MM-DD format', () => {
      const date = new Date(2024, 0, 15); // January 15, 2024
      expect(toLocalYmd(date)).toBe('2024-01-15');
    });

    it('should pad single digit months and days with zero', () => {
      const date = new Date(2024, 0, 5); // January 5, 2024
      expect(toLocalYmd(date)).toBe('2024-01-05');
    });

    it('should handle December correctly', () => {
      const date = new Date(2024, 11, 25); // December 25, 2024
      expect(toLocalYmd(date)).toBe('2024-12-25');
    });
  });

  describe('parseYmd', () => {
    it('should parse YYYY-MM-DD string to Date', () => {
      const result = parseYmd('2024-01-15');

      expect(result.getFullYear()).toBe(2024);
      expect(result.getMonth()).toBe(0); // January is 0
      expect(result.getDate()).toBe(15);
    });

    it('should handle different months', () => {
      const result = parseYmd('2024-12-25');

      expect(result.getFullYear()).toBe(2024);
      expect(result.getMonth()).toBe(11); // December is 11
      expect(result.getDate()).toBe(25);
    });

    it('should be reversible with toLocalYmd', () => {
      const original = '2024-06-15';
      const parsed = parseYmd(original);
      const formatted = toLocalYmd(parsed);

      expect(formatted).toBe(original);
    });
  });

  describe('weekdayName', () => {
    it('should return full weekday name', () => {
      const monday = new Date(2024, 0, 15); // January 15, 2024 is a Monday
      const result = weekdayName(monday);

      expect(result).toBe('Monday');
    });

    it('should handle different weekdays', () => {
      const friday = new Date(2024, 0, 19); // January 19, 2024 is a Friday
      const result = weekdayName(friday);

      expect(result).toBe('Friday');
    });
  });

  describe('firstDayOfMonth', () => {
    it('should return first day of the month', () => {
      const result = firstDayOfMonth('2024-01-15');

      expect(result.getFullYear()).toBe(2024);
      expect(result.getMonth()).toBe(0);
      expect(result.getDate()).toBe(1);
      expect(result.getHours()).toBe(0);
      expect(result.getMinutes()).toBe(0);
      expect(result.getSeconds()).toBe(0);
    });

    it('should handle December correctly', () => {
      const result = firstDayOfMonth('2024-12-25');

      expect(result.getMonth()).toBe(11);
      expect(result.getDate()).toBe(1);
    });
  });

  describe('lastDayOfMonth', () => {
    it('should return last day of January (31)', () => {
      const result = lastDayOfMonth('2024-01-15');

      expect(result.getFullYear()).toBe(2024);
      expect(result.getMonth()).toBe(0);
      expect(result.getDate()).toBe(31);
      expect(result.getHours()).toBe(23);
      expect(result.getMinutes()).toBe(59);
      expect(result.getSeconds()).toBe(59);
      expect(result.getMilliseconds()).toBe(999);
    });

    it('should return last day of February in leap year (29)', () => {
      const result = lastDayOfMonth('2024-02-15');

      expect(result.getDate()).toBe(29);
    });

    it('should return last day of February in non-leap year (28)', () => {
      const result = lastDayOfMonth('2023-02-15');

      expect(result.getDate()).toBe(28);
    });

    it('should return last day of April (30)', () => {
      const result = lastDayOfMonth('2024-04-15');

      expect(result.getDate()).toBe(30);
    });
  });

  describe('startOfDayYmd', () => {
    it('should return start of day for YYYY-MM-DD string', () => {
      const result = startOfDayYmd('2024-01-15');

      expect(result.getFullYear()).toBe(2024);
      expect(result.getMonth()).toBe(0);
      expect(result.getDate()).toBe(15);
      expect(result.getHours()).toBe(0);
      expect(result.getMinutes()).toBe(0);
      expect(result.getSeconds()).toBe(0);
      expect(result.getMilliseconds()).toBe(0);
    });
  });

  describe('endOfDayYmd', () => {
    it('should return end of day for YYYY-MM-DD string', () => {
      const result = endOfDayYmd('2024-01-15');

      expect(result.getFullYear()).toBe(2024);
      expect(result.getMonth()).toBe(0);
      expect(result.getDate()).toBe(15);
      expect(result.getHours()).toBe(23);
      expect(result.getMinutes()).toBe(59);
      expect(result.getSeconds()).toBe(59);
      expect(result.getMilliseconds()).toBe(999);
    });
  });

  describe('timeConverter', () => {
    it('should format time range with AM/PM', () => {
      const time = {
        startTime: new Date('2024-01-15T09:30:00'),
        endTime: new Date('2024-01-15T11:00:00'),
      };

      const result = timeConverter(time);
      
      // Result should contain times and duration
      expect(result).toContain('mins');
      expect(result).toContain('-');
    });

    it('should format time range in 24-hour format', () => {
      const time = {
        startTime: new Date('2024-01-15T09:30:00'),
        endTime: new Date('2024-01-15T11:00:00'),
      };

      const result = timeConverter(time, false);
      
      expect(result).toContain('mins');
      expect(result).toContain('-');
    });

    it('should throw error when startTime is missing', () => {
      const time = {
        startTime: undefined,
        endTime: new Date('2024-01-15T11:00:00'),
      };

      expect(() => timeConverter(time as any)).toThrow('Time Function: startTime and endTime must be defined');
    });

    it('should throw error when endTime is missing', () => {
      const time = {
        startTime: new Date('2024-01-15T09:30:00'),
        endTime: undefined,
      };

      expect(() => timeConverter(time as any)).toThrow('Time Function: startTime and endTime must be defined');
    });

    it('should throw error when startTime is after endTime', () => {
      const time = {
        startTime: new Date('2024-01-15T11:00:00'),
        endTime: new Date('2024-01-15T09:30:00'),
      };

      expect(() => timeConverter(time)).toThrow('Time Function: startTime must be before endTime');
    });

    it('should calculate duration correctly', () => {
      const time = {
        startTime: new Date('2024-01-15T09:00:00'),
        endTime: new Date('2024-01-15T10:30:00'),
      };

      const result = timeConverter(time);
      
      expect(result).toContain('90 mins');
    });
  });
});
