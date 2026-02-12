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

// Layout spacing - use these classes for consistent UI gaps app-wide
export const LAYOUT_SPACING = {
  /** Gap between search/filters and primary action button (e.g. Create) on list pages */
  toolbarGap: 'gap-6',
  /** Bottom padding on toolbar row so there is always visible space above the data table */
  toolbarBottomPadding: 'pb-6',
  /** Vertical space between major sections on list pages (e.g. between toolbar row and table) */
  sectionGap: 'space-y-8',
  /** Margin top for data container (table/card list) below the toolbar - clear gap between search bar and table */
  dataContainerMt: 'mt-6',
} as const;
