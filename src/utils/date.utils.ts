/**
 * Date and time formatting utilities
 * Centralized date/time formatting functions to avoid code duplication
 */

/**
 * Formats a date string to a readable format (e.g., "Jan 15, 2024")
 * @param dateString - ISO date string or date string
 * @returns Formatted date string
 */
export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

/**
 * Formats a time string (currently returns as-is, can be extended for time formatting)
 * @param time - Time string (e.g., "09:00")
 * @returns Formatted time string
 */
export const formatTime = (time: string): string => {
  return time;
};

/**
 * Formats a date and time together
 * @param dateString - ISO date string
 * @param timeString - Time string
 * @returns Combined formatted string
 */
export const formatDateTime = (dateString: string, timeString: string): string => {
  return `${formatDate(dateString)} • ${formatTime(timeString)}`;
};
