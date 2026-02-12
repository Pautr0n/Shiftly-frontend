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

  // Debug: Log session and role
  console.log('Navigation - Session:', session);
  console.log('Navigation - User Role:', userRole);

  if (!userRole) {
    console.log('Navigation - No user role, returning null');
    return null;
  }

  // SUPERADMIN sees all menus, other roles see filtered menus
  const visibleItems = userRole === 'SUPERADMIN' 
    ? navItems 
    : navItems.filter((item) => item.roles.includes(userRole));

  console.log('Navigation - Visible items:', visibleItems.map(i => i.label));

  return (
    <nav className="flex flex-col p-2">
      {visibleItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2 rounded mb-1 transition-colors ${
                isActive
                  ? 'bg-gray-700 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`
            }
          >
            <Icon className="h-5 w-5" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
