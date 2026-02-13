import { useQuery } from '@tanstack/react-query';
import { useSession } from "../features/auth/hooks/useSession";
import { companyService } from '../services/company.service';

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const { session, logout } = useSession();

  const { data: company } = useQuery({
    queryKey: ['company', session?.companyId],
    queryFn: () => companyService.getCompanyById(session!.companyId!),
    enabled: !!session?.companyId,
  });

  const headerTitle =
    session?.role === 'SUPERADMIN'
      ? 'SuperAdmin'
      : company?.name ?? (session?.companyId ? '…' : '');

  return (
    <header className="flex items-center justify-between bg-white border-b border-gray-200 shadow-[0_2px_8px_rgba(0,0,0,0.1)] px-6 py-4 w-full">
      {/* Hamburger menu button for mobile */}
      <button
        className="md:hidden p-2 text-gray-600 hover:text-gray-900 rounded-lg hover-lift"
        onClick={onMenuClick}
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* Title: company name or SuperAdmin */}
      <h1 className="text-xl font-semibold text-gray-800 hidden md:block">{headerTitle || 'Dashboard'}</h1>

      {/* Right side utilities */}
      <div className="flex items-center gap-4">
        {/* User info and logout */}
        <div className="text-right hidden sm:block">
          <div className="text-base font-medium text-gray-800">{session?.username}</div>
          <div className="text-sm text-gray-500">{session?.role}</div>
        </div>

        <button
          onClick={logout}
          className="text-sm text-gray-600 hover:text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors hover-lift"
        >
          Logout
        </button>
      </div>
    </header>
  );
}