import axios, { AxiosError } from 'axios';
import toast from 'react-hot-toast';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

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
  expiresAt: number; // epoch ms
}

export interface ApiError {
  statusCode: number;
  message: string;
  errorCode?: string;
  timestamp?: string;
}

// ============================================================================
// AXIOS INSTANCE
// ============================================================================

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// ============================================================================
// TOKEN STORAGE HELPERS
// ============================================================================

const TOKEN_KEY = 'shifterizator_access_token';
const REFRESH_TOKEN_KEY = 'shifterizator_refresh_token';
const SESSION_KEY = 'shifterizator_session';

export function saveTokens(response: TokenResponse, rememberMe: boolean = true): void {
  const expiresAt = Date.now() + 15 * 60 * 1000; // 15 minutes
  const session: UserSession = {
    userId: response.userId,
    username: response.username,
    role: response.role,
    companyId: response.companyId,
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
    expiresAt,
  };

  const storage = rememberMe ? localStorage : sessionStorage;

  // Save to selected storage
  storage.setItem(TOKEN_KEY, response.accessToken);
  storage.setItem(REFRESH_TOKEN_KEY, response.refreshToken);
  storage.setItem(SESSION_KEY, JSON.stringify(session));

  // Clear the other storage type to avoid conflicts
  if (rememberMe) {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  } else {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(SESSION_KEY);
  }
}

export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY) || sessionStorage.getItem(REFRESH_TOKEN_KEY);
}

export function getSession(): UserSession | null {
  const session = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
  return session ? JSON.parse(session) : null;
}

/**
 * Determines which storage type was used for the current session
 * @returns true if localStorage (rememberMe), false if sessionStorage
 */
function getStoragePreference(): boolean {
  // Check which storage has the session key
  return localStorage.getItem(SESSION_KEY) !== null;
}

/**
 * Validates if the current session and tokens are valid
 * @returns true if session exists, tokens exist, and session hasn't expired
 */
export function isSessionValid(): boolean {
  const session = getSession();
  const accessToken = getAccessToken();
  const refreshToken = getRefreshToken();

  // Check if tokens exist
  if (!accessToken || !refreshToken || !session) {
    return false;
  }

  // Check if session has expired
  if (session.expiresAt <= Date.now()) {
    return false;
  }

  return true;
}

export function clearTokens(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

// ============================================================================
// REQUEST INTERCEPTOR: Add Authorization Header
// ============================================================================

api.interceptors.request.use(
  (config) => {
    // Exclude authentication endpoints from session validation
    // These endpoints don't require a valid session
    const isAuthEndpoint = config.url?.includes('/auth/login') || config.url?.includes('/auth/refresh');
    
    if (!isAuthEndpoint) {
      // Check if session is valid before making authenticated request
      if (!isSessionValid()) {
        // Session invalid - clear tokens and redirect to login
        clearTokens();
        // Only redirect if not already on login page
        if (window.location.pathname !== '/auth/login') {
          toast.error('Your session has expired. Please log in again.');
          // Small delay to ensure toast is visible before redirect
          setTimeout(() => {
            window.location.href = '/auth/login';
          }, 500);
        }
        return Promise.reject(new Error('Session expired or invalid'));
      }
    }

    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ============================================================================
// RESPONSE INTERCEPTOR: Handle Token Refresh & Global Errors
// ============================================================================

let isRefreshing = false;
let failedQueue: Array<(token: string) => void> = [];

const processQueue = (token: string): void => {
  failedQueue.forEach((prom) => prom(token));
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as any;

    // 401: Unauthorized - attempt token refresh
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve) => {
          failedQueue.push((token: string) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(api(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = getRefreshToken();
        if (!refreshToken) {
          clearTokens();
          toast.error('Your session has expired. Please log in again.');
          // Small delay to ensure toast is visible before redirect
          setTimeout(() => {
            window.location.href = '/auth/login';
          }, 500);
          return Promise.reject(createApiError(error));
        }

        const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';
        const response = await axios.post<TokenResponse>(
          `${apiBaseUrl}/auth/refresh`,
          { refreshToken },
          { headers: { 'Content-Type': 'application/json' } }
        );

        const { accessToken } = response.data;
        // Preserve rememberMe preference from existing session
        const rememberMe = getStoragePreference();
        saveTokens(response.data, rememberMe);
        api.defaults.headers.Authorization = `Bearer ${accessToken}`;
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;

        processQueue(accessToken);
        isRefreshing = false;

        return api(originalRequest);
      } catch (refreshError) {
        clearTokens();
        toast.error('Your session has expired. Please log in again.');
        // Small delay to ensure toast is visible before redirect
        setTimeout(() => {
          window.location.href = '/auth/login';
        }, 500);
        isRefreshing = false;
        failedQueue = [];
        return Promise.reject(createApiError(refreshError as AxiosError));
      }
    }

    // 403: Forbidden
    if (error.response?.status === 403) {
      const apiError = createApiError(error);
      const responseData = error.response?.data as any;
      apiError.message = responseData?.message || 'Access denied. You do not have permission to perform this action.';
      return Promise.reject(apiError);
    }

    // 409: Conflict (overlapping availability, duplicate assignment, etc.)
    if (error.response?.status === 409) {
      const apiError = createApiError(error);
      const responseData = error.response?.data as any;
      apiError.message = responseData?.message || 'Operation conflicts with existing data.';
      return Promise.reject(apiError);
    }

    // Other errors
    return Promise.reject(createApiError(error));
  }
);

// ============================================================================
// ERROR FORMATTER
// ============================================================================

function createApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const statusCode = error.response?.status || 500;
    const responseData = error.response?.data as any;

    return {
      statusCode,
      message:
        responseData?.message ||
        error.message ||
        'An unexpected error occurred',
      errorCode: responseData?.error ?? responseData?.errorCode,
      timestamp: responseData?.timestamp,
    };
  }

  return {
    statusCode: 500,
    message: 'An unexpected error occurred',
  };
}
