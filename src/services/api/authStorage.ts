import type { TokenResponse, UserSession } from '@/types/api.types';

const TOKEN_KEY = 'shifterizator_access_token';
const REFRESH_TOKEN_KEY = 'shifterizator_refresh_token';
const SESSION_KEY = 'shifterizator_session';

export function saveTokens(response: TokenResponse, rememberMe: boolean = true): void {
  const expiresAt = Date.now() + 15 * 60 * 1000;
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
  storage.setItem(TOKEN_KEY, response.accessToken);
  storage.setItem(REFRESH_TOKEN_KEY, response.refreshToken);
  storage.setItem(SESSION_KEY, JSON.stringify(session));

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

export function getStoragePreference(): boolean {
  return localStorage.getItem(SESSION_KEY) !== null;
}

export function isSessionValid(): boolean {
  const session = getSession();
  const accessToken = getAccessToken();
  const refreshToken = getRefreshToken();
  if (!accessToken || !refreshToken || !session) return false;
  if (session.expiresAt <= Date.now()) return false;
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
