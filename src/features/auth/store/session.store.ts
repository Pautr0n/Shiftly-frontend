import { create } from 'zustand';
import { api, saveTokens, getSession, clearTokens, getAccessToken, getRefreshToken } from '@/services/api';
import type { TokenResponse, UserSession } from '@/services/api';
import { getApiErrorMessage } from '@/utils/errorUtils';
// ============================================================================
// STORE STATE & ACTIONS
// ============================================================================

interface SessionStore {
  // State
  session: UserSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  login(username: string, password: string, rememberMe?: boolean): Promise<void>;
  logout(): void;
  restoreSession(): void;
  setSession(session: UserSession, rememberMe?: boolean): void;
  clearError(): void;
}

// ============================================================================
// ZUSTAND STORE
// ============================================================================

export const useSessionStore = create<SessionStore>((set) => ({
  // Initial state
  session: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,

  // ========================================================================
  // login()
  // ========================================================================
  login: async (username: string, password: string, rememberMe: boolean = true): Promise<void> => {
    set({ isLoading: true, error: null });

    try {
      const response = await api.post<TokenResponse>('/auth/login', {
        username,
        password,
      });

      const tokenResponse = response.data;

      // Save tokens with rememberMe preference
      saveTokens(tokenResponse, rememberMe);

      // Update store
      const session: UserSession = {
        userId: tokenResponse.userId,
        username: tokenResponse.username,
        role: tokenResponse.role,
        companyId: tokenResponse.companyId,
        accessToken: tokenResponse.accessToken,
        refreshToken: tokenResponse.refreshToken,
        expiresAt: Date.now() + 15 * 60 * 1000, // 15 minutes
      };

      set({
        session,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
    } catch (err: unknown) {
      const errorMessage = getApiErrorMessage(err, 'Login failed. Please try again.');
      set({
        session: null,
        isAuthenticated: false,
        isLoading: false,
        error: errorMessage,
      });
      throw err;
    }
  },

  // ========================================================================
  // logout()
  // ========================================================================
  logout: (): void => {
    clearTokens();
    set({
      session: null,
      isAuthenticated: false,
      error: null,
    });
  },

  // ========================================================================
  // restoreSession()
  // Restore session from storage on app initialization
  // Validates that tokens exist and session hasn't expired
  // ========================================================================
  restoreSession: (): void => {
    const session = getSession();
    const accessToken = getAccessToken();
    const refreshToken = getRefreshToken();

    // Check if tokens exist - if not, clear session state
    if (!accessToken || !refreshToken || !session) {
      clearTokens();
      set({
        session: null,
        isAuthenticated: false,
        error: null,
      });
      return;
    }

    // Check if session has expired
    if (session.expiresAt <= Date.now()) {
      // Session expired, clear it
      clearTokens();
      set({
        session: null,
        isAuthenticated: false,
        error: null,
      });
      return;
    }

    // Session is valid
    set({
      session,
      isAuthenticated: true,
      error: null,
    });
  },

  // ========================================================================
  // setSession()
  // Manually update session (for programmatic updates)
  // ========================================================================
  setSession: (session: UserSession, rememberMe: boolean = true): void => {
    saveTokens({
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      userId: session.userId,
      username: session.username,
      role: session.role,
      companyId: session.companyId,
    }, rememberMe);

    set({
      session,
      isAuthenticated: true,
      error: null,
    });
  },

  // ========================================================================
  // clearError()
  // Clear error state
  // ========================================================================
  clearError: (): void => {
    set({ error: null });
  },
}));
