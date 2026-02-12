import { useMemo } from 'react';
import { useSessionStore } from '../store/session.store';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface UseSessionReturn {
  session: ReturnType<typeof useSessionStore>['session'];
  isAuthenticated: ReturnType<typeof useSessionStore>['isAuthenticated'];
  isLoading: ReturnType<typeof useSessionStore>['isLoading'];
  error: ReturnType<typeof useSessionStore>['error'];
  login: ReturnType<typeof useSessionStore>['login'];
  logout: ReturnType<typeof useSessionStore>['logout'];
  restoreSession: ReturnType<typeof useSessionStore>['restoreSession'];
  clearError: ReturnType<typeof useSessionStore>['clearError'];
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
