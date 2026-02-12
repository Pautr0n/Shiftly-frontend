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
    <header className="flex items-center justify-between bg-white border-b border-gray-200 shadow-sm px-6 py-4 w-full">
      {/* Hamburger menu button for mobile */}
      <button
        className="md:hidden text-gray-600 hover:text-gray-900"
        onClick={onMenuClick}
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* Title: company name or SuperAdmin */}
      <h1 className="text-lg font-semibold text-gray-800 hidden md:block">{headerTitle || 'Dashboard'}</h1>

      {/* Right side utilities */}
      <div className="flex items-center gap-4">
        {/* Notification bell */}
        <button className="relative p-2 text-gray-600 hover:text-gray-900 rounded-full hover:bg-gray-100 transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          {/* Badge for notifications */}
          <span className="absolute top-1 right-1 h-2 w-2 bg-orange-500 rounded-full"></span>
        </button>

        {/* User info and logout */}
        <div className="text-right hidden sm:block">
          <div className="font-medium text-gray-800">{session?.username}</div>
          <div className="text-sm text-gray-500">{session?.role}</div>
        </div>

        <button
          onClick={logout}
          className="text-sm text-gray-600 hover:text-gray-900 px-3 py-1 rounded transition-colors"
        >
          Logout
        </button>
      </div>
    </header>
  );
}