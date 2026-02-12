import axios, { AxiosError } from 'axios';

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

export function saveTokens(response: TokenResponse): void {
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

  localStorage.setItem(TOKEN_KEY, response.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, response.refreshToken);
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function getSession(): UserSession | null {
  const session = localStorage.getItem(SESSION_KEY);
  return session ? JSON.parse(session) : null;
}

export function clearTokens(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(SESSION_KEY);
}

// ============================================================================
// REQUEST INTERCEPTOR: Add Authorization Header
// ============================================================================

api.interceptors.request.use(
  (config) => {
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
          window.location.href = '/auth/login';
          return Promise.reject(createApiError(error));
        }

        const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';
        const response = await axios.post<TokenResponse>(
          `${apiBaseUrl}/auth/refresh`,
          { refreshToken },
          { headers: { 'Content-Type': 'application/json' } }
        );

        const { accessToken } = response.data;
        saveTokens(response.data);
        api.defaults.headers.Authorization = `Bearer ${accessToken}`;
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;

        processQueue(accessToken);
        isRefreshing = false;

        return api(originalRequest);
      } catch (refreshError) {
        clearTokens();
        window.location.href = '/auth/login';
        isRefreshing = false;
        failedQueue = [];
        return Promise.reject(createApiError(refreshError as AxiosError));
      }
    }

    // 403: Forbidden
    if (error.response?.status === 403) {
      const apiError = createApiError(error);
      apiError.message = 'Access denied. You do not have permission to perform this action.';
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
      errorCode: responseData?.errorCode,
      timestamp: responseData?.timestamp,
    };
  }

  return {
    statusCode: 500,
    message: 'An unexpected error occurred',
  };
}
