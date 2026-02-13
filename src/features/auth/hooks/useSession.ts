import { useMemo } from 'react';
import { useSessionStore } from '../store/session.store';
import type { UserSession } from '../../../services/api';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface UseSessionReturn {
  session: UserSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (username: string, password: string, rememberMe?: boolean) => Promise<void>;
  logout: () => void;
  restoreSession: () => void;
  clearError: () => void;
}

// ============================================================================
// HOOK
// ============================================================================

/**
 * useSession Hook
 *
 * Provides a stable interface to the session store with memoized state and actions.
 * Use this hook in components to access authentication state and methods.
 *
 * @example
 * const { session, isAuthenticated, login, logout } = useSession();
 *
 * @returns {UseSessionReturn} Stable session object with state and actions
 */
export function useSession(): UseSessionReturn {
  const session = useSessionStore((state) => state.session);
  const isAuthenticated = useSessionStore((state) => state.isAuthenticated);
  const isLoading = useSessionStore((state) => state.isLoading);
  const error = useSessionStore((state) => state.error);
  const login = useSessionStore((state) => state.login);
  const logout = useSessionStore((state) => state.logout);
  const restoreSession = useSessionStore((state) => state.restoreSession);
  const clearError = useSessionStore((state) => state.clearError);

  // Memoize the return object to prevent unnecessary re-renders
  return useMemo(
    () => ({
      session,
      isAuthenticated,
      isLoading,
      error,
      login,
      logout,
      restoreSession,
      clearError,
    }),
    [session, isAuthenticated, isLoading, error, login, logout, restoreSession, clearError]
  );
}
