/**
 * Application-wide constants
 * Centralized constants to avoid magic strings and numbers
 */

// Pagination defaults
export const DEFAULT_PAGE_SIZE = 10;
export const DEFAULT_PAGE = 1;

// API timeouts
export const API_TIMEOUT = 30000; // 30 seconds

// Date formats
export const DATE_FORMAT = 'YYYY-MM-DD';
export const TIME_FORMAT = 'HH:mm';

// Roles
export const ROLES = {
  SUPERADMIN: 'SUPERADMIN',
  COMPANYADMIN: 'COMPANYADMIN',
  SHIFTMANAGER: 'SHIFTMANAGER',
  EMPLOYEE: 'EMPLOYEE',
} as const;

// Common messages
export const MESSAGES = {
  LOADING: 'Loading...',
  NO_DATA: 'No data available',
  ERROR: 'An error occurred',
  SUCCESS: 'Operation completed successfully',
} as const;
