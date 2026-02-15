import { NavLink } from 'react-router-dom';
import { useSession } from '@/features/auth/hooks/useSession';
import { NAV_ITEMS } from '@/config/routes.config';

export default function Navigation() {
  const { session } = useSession();
  const userRole = session?.role;

  if (!userRole) {
    return null;
  }

  const visibleItems = userRole === 'SUPERADMIN'
    ? NAV_ITEMS
    : NAV_ITEMS.filter((item) => item.roles.includes(userRole));

  return (
    <nav className="flex flex-col gap-2 py-4">
      {visibleItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                isActive
                  ? 'bg-[#28A745] text-white shadow-[0_2px_8px_rgba(0,0,0,0.1)]'
                  : 'text-white hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="h-5 w-5 flex-shrink-0" />
            <span className="text-base font-medium">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
