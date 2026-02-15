import { useSession } from './useSession';
import { getSession } from '@/services/api';
import type { UserSession } from '@/services/api';

export function useEffectiveSession(): {
  session: UserSession | null;
  isAuthenticated: boolean;
} {
  const { session: storeSession, isAuthenticated: storeAuthenticated } = useSession();
  const storageSession = getSession();
  const storageValid = storageSession !== null && storageSession.expiresAt > Date.now();
  const session = storeSession ?? (storageValid ? storageSession : null);
  const isAuthenticated = storeAuthenticated || (storageValid && storageSession !== null);
  return { session, isAuthenticated };
}
