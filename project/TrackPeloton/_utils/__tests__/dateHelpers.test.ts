import {
  startOfDay,
  endOfDay,
  isToday,
  isNext7Days,
  formatSessionDate,
  formatFullDate,
  isInTrackingWindow,
  getNext7DaysRange,
  getTodayRange,
} from '../dateHelpers';

describe('dateHelpers', () => {
  describe('startOfDay', () => {
    it('should set time to 00:00:00.000', () => {
      const date = new Date('2024-01-15T14:30:45.123');
      const result = startOfDay(date);

      expect(result.getHours()).toBe(0);
      expect(result.getMinutes()).toBe(0);
      expect(result.getSeconds()).toBe(0);
      expect(result.getMilliseconds()).toBe(0);
      expect(result.getDate()).toBe(15);
      expect(result.getMonth()).toBe(0);
      expect(result.getFullYear()).toBe(2024);
    });

    it('should not modify the original date', () => {
      const date = new Date('2024-01-15T14:30:45.123');
      const original = date.getTime();
      startOfDay(date);

      expect(date.getTime()).toBe(original);
    });
  });

  describe('endOfDay', () => {
    it('should set time to 23:59:59.999', () => {
      const date = new Date('2024-01-15T14:30:45.123');
      const result = endOfDay(date);

      expect(result.getHours()).toBe(23);
      expect(result.getMinutes()).toBe(59);
      expect(result.getSeconds()).toBe(59);
      expect(result.getMilliseconds()).toBe(999);
      expect(result.getDate()).toBe(15);
      expect(result.getMonth()).toBe(0);
      expect(result.getFullYear()).toBe(2024);
    });

    it('should not modify the original date', () => {
      const date = new Date('2024-01-15T14:30:45.123');
      const original = date.getTime();
      endOfDay(date);

      expect(date.getTime()).toBe(original);
    });
  });

  describe('isToday', () => {
    it('should return true for current date', () => {
      const today = new Date();
      expect(isToday(today)).toBe(true);
    });

    it('should return false for past date', () => {
      const pastDate = new Date('2020-01-01');
      expect(isToday(pastDate)).toBe(false);
    });

    it('should return false for future date', () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 1);
      expect(isToday(futureDate)).toBe(false);
    });

    it('should return true for same date with different time', () => {
      const now = new Date();
      const sameDate = new Date(now);
      sameDate.setHours(23, 59, 59);
      expect(isToday(sameDate)).toBe(true);
    });
  });

  describe('isNext7Days', () => {
    it('should return true for today', () => {
      const today = new Date();
      expect(isNext7Days(today)).toBe(true);
    });

    it('should return true for tomorrow', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      expect(isNext7Days(tomorrow)).toBe(true);
    });

    it('should return true for 6 days from now', () => {
      const future = new Date();
      future.setDate(future.getDate() + 6);
      expect(isNext7Days(future)).toBe(true);
    });

    it('should return false for 8 days from now', () => {
      const future = new Date();
      future.setDate(future.getDate() + 8);
      expect(isNext7Days(future)).toBe(false);
    });

    it('should return false for yesterday', () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      expect(isNext7Days(yesterday)).toBe(false);
    });
  });

  describe('formatSessionDate', () => {
    it('should format date as "MMM DD"', () => {
      const date = new Date('2024-01-15');
      const result = formatSessionDate(date);

      expect(result).toMatch(/Jan 1[45]/); // Account for timezone differences
    });

    it('should handle different months', () => {
      const date = new Date('2024-12-25');
      const result = formatSessionDate(date);

      expect(result).toMatch(/Dec 2[45]/);
    });
  });

  describe('formatFullDate', () => {
    it('should format date with weekday, month, day, and year', () => {
      const date = new Date('2024-01-15');
      const result = formatFullDate(date);

      expect(result).toContain('2024');
      expect(result).toContain('January');
    });
  });

  describe('isInTrackingWindow', () => {
    it('should return true when within default 30 minute window', () => {
      const sessionTime = new Date();
      const currentTime = new Date(sessionTime);
      currentTime.setMinutes(currentTime.getMinutes() + 15);

      expect(isInTrackingWindow(sessionTime, currentTime)).toBe(true);
    });

    it('should return true when exactly at window boundary', () => {
      const sessionTime = new Date();
      const currentTime = new Date(sessionTime);
      currentTime.setMinutes(currentTime.getMinutes() + 30);

      expect(isInTrackingWindow(sessionTime, currentTime)).toBe(true);
    });

    it('should return false when outside window', () => {
      const sessionTime = new Date();
      const currentTime = new Date(sessionTime);
      currentTime.setMinutes(currentTime.getMinutes() + 45);

      expect(isInTrackingWindow(sessionTime, currentTime)).toBe(false);
    });

    it('should work with custom window size', () => {
      const sessionTime = new Date();
      const currentTime = new Date(sessionTime);
      currentTime.setMinutes(currentTime.getMinutes() + 45);

      expect(isInTrackingWindow(sessionTime, currentTime, 60)).toBe(true);
      expect(isInTrackingWindow(sessionTime, currentTime, 30)).toBe(false);
    });

    it('should handle past times correctly', () => {
      const sessionTime = new Date();
      const currentTime = new Date(sessionTime);
      currentTime.setMinutes(currentTime.getMinutes() - 20);

      expect(isInTrackingWindow(sessionTime, currentTime)).toBe(true);
    });
  });

  describe('getNext7DaysRange', () => {
    it('should return start of today and end 7 days from now', () => {
      const { start, end } = getNext7DaysRange();

      const today = new Date();
      expect(start.getHours()).toBe(0);
      expect(start.getMinutes()).toBe(0);
      expect(start.getSeconds()).toBe(0);
      expect(start.getMilliseconds()).toBe(0);

      // The function adds 7 days then subtracts 1ms, so it's just under 7 days
      const diffDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      expect(diffDays).toBe(6);
    });

    it('should return valid date range', () => {
      const { start, end } = getNext7DaysRange();

      expect(start).toBeInstanceOf(Date);
      expect(end).toBeInstanceOf(Date);
      expect(end.getTime()).toBeGreaterThan(start.getTime());
    });
  });

  describe('getTodayRange', () => {
    it('should return start and end of today', () => {
      const { start, end } = getTodayRange();

      expect(start.getHours()).toBe(0);
      expect(start.getMinutes()).toBe(0);
      expect(start.getSeconds()).toBe(0);
      expect(start.getMilliseconds()).toBe(0);

      expect(end.getHours()).toBe(23);
      expect(end.getMinutes()).toBe(59);
      expect(end.getSeconds()).toBe(59);
      expect(end.getMilliseconds()).toBe(999);

      expect(start.getDate()).toBe(end.getDate());
      expect(start.getMonth()).toBe(end.getMonth());
      expect(start.getFullYear()).toBe(end.getFullYear());
    });

    it('should return valid date range', () => {
      const { start, end } = getTodayRange();

      expect(start).toBeInstanceOf(Date);
      expect(end).toBeInstanceOf(Date);
      expect(end.getTime()).toBeGreaterThan(start.getTime());
    });
  });
});
