/**
 * @file Date Helper Functions
 * @description Centralized date filtering and formatting utilities for TrackPeloton
 *
 * This module provides consistent date manipulation functions used across
 * the application for session filtering, time calculations, and display formatting.
 *
 * @module _utils/dateHelpers
 */

/**
 * Get start of day (00:00:00.000)
 *
 * @param {Date} d - Input date
 * @returns {Date} New date object set to start of day
 *
 * @example
 * const start = startOfDay(new Date());
 * // Returns: 2024-01-15 00:00:00.000
 */
export const startOfDay = (d: Date): Date => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

/**
 * Get end of day (23:59:59.999)
 *
 * @param {Date} d - Input date
 * @returns {Date} New date object set to end of day
 *
 * @example
 * const end = endOfDay(new Date());
 * // Returns: 2024-01-15 23:59:59.999
 */
export const endOfDay = (d: Date): Date => {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
};

/**
 * Check if date is today
 *
 * @param {Date} d - Date to check
 * @returns {boolean} True if date is today
 *
 * @example
 * isToday(new Date()); // true
 * isToday(new Date('2020-01-01')); // false
 */
export const isToday = (d: Date): boolean => {
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
};

/**
 * Check if date is within next 7 days (including today)
 *
 * @param {Date} d - Date to check
 * @returns {boolean} True if date is within next 7 days
 *
 * @example
 * const tomorrow = new Date();
 * tomorrow.setDate(tomorrow.getDate() + 1);
 * isNext7Days(tomorrow); // true
 *
 * const nextMonth = new Date();
 * nextMonth.setMonth(nextMonth.getMonth() + 1);
 * isNext7Days(nextMonth); // false
 */
export const isNext7Days = (d: Date): boolean => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  end.setMilliseconds(end.getMilliseconds() - 1);
  return d >= start && d <= end;
};

/**
 * Format date for session card display (e.g., "Jan 15")
 *
 * @param {Date} date - Date to format
 * @returns {string} Formatted date string
 *
 * @example
 * formatSessionDate(new Date('2024-01-15'));
 * // Returns: "Jan 15"
 */
export const formatSessionDate = (date: Date): string => {
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
};

/**
 * Format date for full display (e.g., "Monday, January 15, 2024")
 *
 * @param {Date} date - Date to format
 * @returns {string} Formatted date string
 *
 * @example
 * formatFullDate(new Date('2024-01-15'));
 * // Returns: "Monday, January 15, 2024"
 */
export const formatFullDate = (date: Date): string => {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

/**
 * Check if session is within tracking window (default 30 minutes)
 *
 * @param {Date} sessionStartTime - When the session is scheduled to start
 * @param {Date} currentTime - Current time to compare against
 * @param {number} windowMinutes - Size of tracking window in minutes (default: 30)
 * @returns {boolean} True if within tracking window
 *
 * @example
 * const sessionTime = new Date();
 * sessionTime.setMinutes(sessionTime.getMinutes() + 15);
 * isInTrackingWindow(sessionTime, new Date()); // true
 *
 * sessionTime.setMinutes(sessionTime.getMinutes() + 60);
 * isInTrackingWindow(sessionTime, new Date()); // false
 */
export const isInTrackingWindow = (
  sessionStartTime: Date,
  currentTime: Date,
  windowMinutes: number = 30
): boolean => {
  const diffMin =
    Math.abs(sessionStartTime.getTime() - currentTime.getTime()) / (60 * 1000);
  return diffMin <= windowMinutes;
};

/**
 * Get date range for "next 7 days" filter
 *
 * @returns {{ start: Date; end: Date }} Start and end dates for 7-day range
 *
 * @example
 * const { start, end } = getNext7DaysRange();
 * // Use for Firestore queries: where('startAt', '>=', start).where('startAt', '<=', end)
 */
export const getNext7DaysRange = (): { start: Date; end: Date } => {
  const start = startOfDay(new Date());
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  end.setMilliseconds(end.getMilliseconds() - 1);
  return { start, end };
};

/**
 * Get date range for "today" filter
 *
 * @returns {{ start: Date; end: Date }} Start and end dates for today
 *
 * @example
 * const { start, end } = getTodayRange();
 * // Use for Firestore queries: where('startAt', '>=', start).where('startAt', '<=', end)
 */
export const getTodayRange = (): { start: Date; end: Date } => {
  const start = startOfDay(new Date());
  const end = endOfDay(new Date());
  return { start, end };
};
