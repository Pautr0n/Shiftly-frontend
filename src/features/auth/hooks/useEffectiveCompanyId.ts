import { useSearchParams } from 'react-router-dom';
import { useSession } from './useSession';
import { getSession } from '../../../services/api';

function isSuperAdminRole(role: string | undefined): boolean {
  return String(role ?? '').toUpperCase() === 'SUPERADMIN';
}

/**
 * For SUPERADMIN: companyId comes from URL search params (?companyId=1).
 * For other roles: companyId comes from session.
 * Returns effectiveCompanyId (number | null), whether to show the company picker (SUPERADMIN with no company selected), and a setter for SUPERADMIN.
 * Uses session from store with fallback to storage (same as ProtectedRoute) so the picker shows correctly before store has hydrated.
 */
export function useEffectiveCompanyId(): {
  effectiveCompanyId: number | null;
  showCompanyPicker: boolean;
  setCompanyId: (id: number) => void;
  clearCompanyId: () => void;
} {
  const { session } = useSession();
  const [searchParams, setSearchParams] = useSearchParams();

  // Use storage fallback so we have session immediately when coming from ProtectedRoute (store may not have hydrated yet)
  const storageSession = getSession();
  const effectiveSession = session ?? (storageSession && storageSession.expiresAt > Date.now() ? storageSession : null);
  const isSuperAdmin = isSuperAdminRole(effectiveSession?.role);

  const paramCompanyId = searchParams.get('companyId');
  const parsed = paramCompanyId ? parseInt(paramCompanyId, 10) : null;
  const hasValidUrlCompanyId = parsed != null && !Number.isNaN(parsed) && parsed > 0;
  const effectiveCompanyId = isSuperAdmin
    ? (hasValidUrlCompanyId ? parsed : null)
    : (effectiveSession?.companyId ?? null);

  // Show company picker when user is SUPERADMIN and no company is selected in the URL
  const showCompanyPicker = isSuperAdmin && effectiveCompanyId === null;

  const setCompanyId = (id: number) => {
    setSearchParams({ companyId: String(id) });
  };

  const clearCompanyId = () => {
    setSearchParams({});
  };

  return {
    effectiveCompanyId,
    showCompanyPicker,
    setCompanyId,
    clearCompanyId,
  };
}
