import { useSession } from "../features/auth/hooks/useSession";

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const { session, logout } = useSession();

  return (
    <header className="flex items-center justify-between bg-header-bg border-b border-gray-200 shadow-sm px-6 py-4 w-full">
      {/* Botón hamburguesa en móvil */}
      <button
        className="md:hidden text-gray-600 hover:text-gray-900"
        onClick={onMenuClick}
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <h1 className="text-lg font-semibold text-gray-800">Dashboard</h1>

      <div className="flex items-center gap-6">
        <div className="text-right hidden sm:block">
          <div className="font-medium text-gray-800">{session?.username}</div>
          <div className="text-sm text-gray-500">{session?.role}</div>
        </div>

        <button
          onClick={logout}
          className="text-sm text-red-600 hover:text-red-700 hover:underline px-3 py-1 rounded transition-colors"
        >
          Logout
        </button>
      </div>
    </header>
  );
}