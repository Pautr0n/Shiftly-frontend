import { useSearchParams } from 'react-router-dom';
import { useEffectiveSession } from './useEffectiveSession';

function isSuperAdminRole(role: string | undefined): boolean {
  return String(role ?? '').toUpperCase() === 'SUPERADMIN';
}

export function useEffectiveCompanyId(): {
  effectiveCompanyId: number | null;
  showCompanyPicker: boolean;
  setCompanyId: (id: number) => void;
  clearCompanyId: () => void;
} {
  const { session: effectiveSession } = useEffectiveSession();
  const [searchParams, setSearchParams] = useSearchParams();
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
