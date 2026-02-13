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

// 8px Grid Spacing System (MANDATORY - all spacing must be multiples of 8px)
export const SPACING = {
  // Base 8px multiples
  xs: '8px',    // 8px
  sm: '16px',   // 16px
  md: '24px',   // 24px
  lg: '32px',   // 32px
  xl: '40px',   // 40px
  '2xl': '48px', // 48px
  '3xl': '64px', // 64px
  
  // Tailwind classes (8px grid)
  xsClass: 'p-2',      // 8px padding
  smClass: 'p-4',      // 16px padding
  mdClass: 'p-6',      // 24px padding
  lgClass: 'p-8',      // 32px padding
  
  // Container padding
  containerPaddingX: 'px-4 md:px-6',  // 16-24px sides
  containerPaddingY: 'py-8',          // 32px top/bottom
  
  // Section margins
  sectionMargin: 'mb-8 md:mb-12',     // 32-48px between sections
  
  // Element spacing
  elementGap: 'gap-2',                // 8px between related elements
  elementGapMd: 'gap-4',              // 16px between related elements
  groupGap: 'gap-6',                  // 24px between groups
  
  // Button padding
  buttonPaddingY: 'py-3',              // 12px vertical
  buttonPaddingX: 'px-6',              // 24px horizontal
  
  // Card spacing
  cardMarginBottom: 'mb-4',            // 16px margin-bottom
  
  // Form spacing
  formFieldGap: 'gap-2',              // 8px between label/input
  
  // Sidebar
  sidebarPadding: 'p-6',              // 24px padding
  
  // Grid gutters
  gridGutter: 'gap-6',                // 24px gutters
} as const;

// Layout spacing - use these classes for consistent UI gaps app-wide
export const LAYOUT_SPACING = {
  /** Gap between search/filters and primary action button (e.g. Create) on list pages */
  toolbarGap: 'gap-4',                 // 16px (8px grid)
  /** Bottom padding on toolbar row so there is always visible space above the data table */
  toolbarBottomPadding: 'pb-6',        // 24px (8px grid)
  /** Vertical space between major sections on list pages (e.g. between toolbar row and table) */
  sectionGap: 'space-y-8',             // 32px (8px grid)
  /** Margin top for data container (table/card list) below the toolbar - clear gap between search bar and table */
  dataContainerMt: 'mt-8',             // 32px (8px grid)
} as const;
