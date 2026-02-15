// Common types
export type Role =
  | 'SUPERADMIN'
  | 'COMPANYADMIN'
  | 'SHIFTMANAGER'
  | 'READONLYMANAGER'
  | 'EMPLOYEE';

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  userId: number;
  username: string;
  role: Role;
  companyId: number | null;
}

export interface UserSession {
  userId: number;
  username: string;
  role: Role;
  companyId: number | null;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface ApiError {
  statusCode: number;
  message: string;
  errorCode?: string;
  timestamp?: string;
}

export interface PaginatedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

// Company types
export interface CompanyResponseDto {
  id: number;
  name: string;
  legalName?: string;
  taxId: string;
  email: string;
  phone?: string;
  country?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyRequestDto {
  name: string;
  legalName?: string;
  taxId: string;
  email: string;
  phone?: string;
  country?: string;
}

// Location types
export interface LocationResponseDto {
  id: number;
  name: string;
  address: string;
  companyId: number;
  openDaysOfWeek?: string[];
  firstDayOfWeek?: string;
}

export interface LocationRequestDto {
  name: string;
  address: string;
  companyId: number;
  openDaysOfWeek?: string[];
  firstDayOfWeek?: string;
}

// Position types
export interface PositionDto {
  id: number;
  name: string;
  companyId: number;
}

// Employee types
export interface EmployeeResponseDto {
  id: number;
  name: string;
  surname: string;
  email?: string;
  phone?: string;
  positionId?: number | null;
  position: string;
  companyIds: number[];
  companies: string[];
  locations: string[];
  languages: string[];
  preferredDayOff?: string;
  shiftsPerWeek?: number | null;
  preferredShiftTemplateIds: number[];
  createdAt: string;
  updatedAt: string;
  userId?: number | null;
  linkedUsername?: string | null;
  profilePictureUrl?: string | null;
}

export interface EmployeeRequestDto {
  name: string;
  surname: string;
  email?: string;
  phone?: string;
  positionId: number;
  companyIds: number[];
  locationIds: number[];
  languageIds: number[];
  preferredDayOff?: string;
  shiftsPerWeek?: number | null;
  preferredShiftTemplateIds?: number[];
  userId?: number | null;
  profilePictureUrl?: string | null;
}

export interface AssignableUserDto {
  id: number;
  username: string;
}

// User types
export interface UserResponseDto {
  id: number;
  username: string;
  email: string;
  phone?: string;
  role: Role;
  companyId?: number;
  isActive: boolean;
  profilePictureUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserRequestDto {
  username: string;
  email: string;
  password: string;
  phone?: string;
  role: Role;
  companyId?: number;
}

// Availability types
export type AvailabilityType =
  | 'AVAILABLE'
  | 'VACATION'
  | 'SICK_LEAVE'
  | 'PERSONAL_LEAVE'
  | 'UNJUSTIFIED_ABSENCE'
  | 'UNAVAILABLE';

export interface AvailabilityResponseDto {
  id: number;
  employeeId: number;
  employeeName: string;
  startDate: string;
  endDate: string;
  type: AvailabilityType;
  createdAt: string;
  updatedAt: string;
}

export interface AvailabilityRequestDto {
  employeeId: number;
  startDate: string;
  endDate: string;
  type: AvailabilityType;
}

// Shift Template types
export interface ShiftTemplateResponseDto {
  id: number;
  locationId: number;
  locationName: string;
  startTime: string;
  endTime: string;
  /** Total required employees (backend may send as totalRequiredEmployees) */
  requiredEmployees?: number;
  totalRequiredEmployees?: number;
  idealEmployees?: number;
  description?: string;
  requiredPositions: Array<{
    positionId: number;
    positionName: string;
    requiredCount: number;
    idealCount?: number;
  }>;
  requiredLanguages: string[];
  /** Per-language required count (languageId, languageName, requiredCount). */
  requiredLanguageRequirements?: Array<{
    languageId: number;
    languageName: string;
    requiredCount: number;
  }>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ShiftTemplateRequestDto {
  locationId: number;
  startTime: string;
  endTime: string;
  description?: string;
  requiredPositions: Array<{
    positionId: number;
    requiredCount: number;
    idealCount?: number;
  }>;
  requiredLanguageIds?: number[];
  /** Per-language required count. When non-empty, backend uses this instead of requiredLanguageIds. */
  requiredLanguageRequirements?: Array<{ languageId: number; requiredCount: number }>;
  isActive: boolean;
}

// Shift instance requirement status (per-position / per-language)
export interface PositionRequirementStatusDto {
  positionId: number;
  positionName: string;
  requiredCount: number;
  idealCount?: number;
  assignedCount: number;
}

export interface LanguageRequirementStatusDto {
  languageId: number;
  languageName: string;
  requiredCount: number;
  assignedCount: number;
}

// Shift Instance types
export interface ShiftInstanceResponseDto {
  id: number;
  shiftTemplateId: number;
  locationId: number;
  locationName: string;
  date: string;
  startTime: string;
  endTime: string;
  requiredEmployees: number;
  idealEmployees?: number;
  isComplete: boolean;
  notes?: string;
  /** Backend may send assignedEmployees */
  assignedEmployeesCount?: number;
  assignedEmployees?: number;
  positionRequirementStatus?: PositionRequirementStatusDto[];
  languageRequirementStatus?: LanguageRequirementStatusDto[];
  createdAt: string;
  updatedAt: string;
}

export interface ShiftInstanceRequestDto {
  shiftTemplateId?: number;
  locationId: number;
  date: string;
  startTime: string;
  endTime: string;
  requiredEmployees: number;
  idealEmployees?: number;
  notes?: string;
}

export interface GenerateMonthRequestDto {
  locationId: number;
  year: number;
  month: number;
}

export interface GenerateRangeRequestDto {
  locationId: number;
  startDate: string;
  endDate: string;
  replaceExisting?: boolean;
}

export interface GenerateRangeResponseDto {
  count: number;
  instances: ShiftInstanceResponseDto[];
}

export interface ShiftGenerationConflictDto {
  message: string;
  existingDates: string[];
}

export interface ScheduleDayRequestDto {
  locationId: number;
  date: string;
}

// Shift Assignment types
export interface ShiftAssignmentResponseDto {
  id: number;
  shiftInstanceId: number;
  employeeId: number;
  employeeName: string;
  isConfirmed: boolean;
  assignedAt: string;
  assignedBy?: string;
  confirmedAt?: string;
  warnings: string[];
}

export interface ShiftAssignmentRequestDto {
  shiftInstanceId: number;
  employeeId: number;
}

// Blackout Day types
export interface BlackoutDayResponseDto {
  id: number;
  locationId: number;
  locationName: string;
  date: string;
  reason: string;
  appliesToCompany: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BlackoutDayRequestDto {
  locationId: number;
  date: string;
  reason: string;
  appliesToCompany?: boolean;
}

// Special Opening Hours types (backend uses openTime/closeTime)
export interface SpecialOpeningHoursResponseDto {
  id: number;
  locationId: number;
  locationName: string;
  date: string;
  openTime: string;
  closeTime: string;
  reason: string;
  colorCode?: string;
  appliesToCompany: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SpecialOpeningHoursRequestDto {
  locationId: number;
  date: string;
  openTime: string;
  closeTime: string;
  reason: string;
  colorCode?: string;
  appliesToCompany?: boolean;
}

// Language types
export interface LanguageResponseDto {
  id: number;
  code: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface LanguageRequestDto {
  code: string;
  name: string;
}

// Employee Preferences types
export interface EmployeePreferencesResponseDto {
  preferredDayOff?: string;
  preferredShiftTemplateIds: number[];
  shiftsPerWeek?: number | null;
}

export interface EmployeePreferencesRequestDto {
  preferredDayOff?: string;
  preferredShiftTemplateIds: number[];
  shiftsPerWeek?: number | null;
}

// Change Password types
export interface ChangePasswordRequestDto {
  currentPassword: string;
  newPassword: string;
}

// Reset Password types
export interface ResetPasswordRequestDto {
  newPassword: string;
}

// Notification types
export type NotificationType = 'SHIFT_ASSIGNED' | 'SHIFT_UNASSIGNED';

export interface NotificationResponseDto {
  id: number;
  type: NotificationType;
  title: string;
  body: string | null;
  read: boolean;
  createdAt: string;
  relatedEntityType: string | null;
  relatedEntityId: number | null;
}
