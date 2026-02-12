import { useSession } from "../features/auth/hooks/useSession";

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const { session, logout } = useSession();

  return (
    <header className="flex items-center justify-between bg-white shadow px-4 py-3">
      {/* Botón hamburguesa en móvil */}
      <button
        className="md:hidden text-gray-600"
        onClick={onMenuClick}
      >
        ☰
      </button>

      <h1 className="text-lg font-semibold">Dashboard</h1>

      <div className="flex items-center gap-4">
        <div className="text-right">
          <div className="font-medium">{session?.username}</div>
          <div className="text-sm text-gray-500">{session?.role}</div>
        </div>

        <button
          onClick={logout}
          className="text-sm text-red-600 hover:underline"
        >
          Logout
        </button>
      </div>
    </header>
  );
}