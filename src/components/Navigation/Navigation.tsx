import { NavLink } from 'react-router-dom';
import { useSession } from '../../features/auth/hooks/useSession';
import {
  FiHome,
  FiMapPin,
  FiUsers,
  FiBriefcase,
  FiUser,
  FiCalendar,
  FiFileText,
  FiXCircle,
  FiClock,
  FiGlobe,
  FiSettings,
  FiLayers,
  FiCheckCircle,
} from 'react-icons/fi';
import type { Role } from '../../types/api.types';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: Role[];
}

const navItems: NavItem[] = [
  {
    to: '/',
    label: 'Dashboard',
    icon: FiHome,
    roles: ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'READONLYMANAGER', 'EMPLOYEE'],
  },
  {
    to: '/companies',
    label: 'Companies',
    icon: FiLayers,
    roles: ['SUPERADMIN'],
  },
  {
    to: '/locations',
    label: 'Locations',
    icon: FiMapPin,
    roles: ['COMPANYADMIN', 'SHIFTMANAGER'],
  },
  {
    to: '/employees',
    label: 'Employees',
    icon: FiUsers,
    roles: ['COMPANYADMIN', 'SHIFTMANAGER', 'EMPLOYEE'],
  },
  {
    to: '/positions',
    label: 'Positions',
    icon: FiBriefcase,
    roles: ['COMPANYADMIN'],
  },
  {
    to: '/users',
    label: 'Users',
    icon: FiUser,
    roles: ['COMPANYADMIN'],
  },
  {
    to: '/shifts',
    label: 'Shifts',
    icon: FiCalendar,
    roles: ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'READONLYMANAGER', 'EMPLOYEE'],
  },
  {
    to: '/availability',
    label: 'Availability',
    icon: FiCheckCircle,
    roles: ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'EMPLOYEE'],
  },
  {
    to: '/shift-templates',
    label: 'Shift Templates',
    icon: FiFileText,
    roles: ['COMPANYADMIN', 'SHIFTMANAGER'],
  },
  {
    to: '/blackout-days',
    label: 'Blackout Days',
    icon: FiXCircle,
    roles: ['COMPANYADMIN', 'SHIFTMANAGER'],
  },
  {
    to: '/special-opening-hours',
    label: 'Special Hours',
    icon: FiClock,
    roles: ['COMPANYADMIN', 'SHIFTMANAGER'],
  },
  {
    to: '/languages',
    label: 'Languages',
    icon: FiGlobe,
    roles: ['COMPANYADMIN'],
  },
  {
    to: '/settings',
    label: 'Settings',
    icon: FiSettings,
    roles: ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'READONLYMANAGER', 'EMPLOYEE'],
  },
];

export default function Navigation() {
  const { session } = useSession();
  const userRole = session?.role;

  if (!userRole) {
    return null;
  }

  // SUPERADMIN sees all menus, other roles see filtered menus
  const visibleItems = userRole === 'SUPERADMIN' 
    ? navItems 
    : navItems.filter((item) => item.roles.includes(userRole));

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
