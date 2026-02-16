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
  FiClipboard,
} from 'react-icons/fi';
import type { Role } from '@/types/api.types';

export const ROUTE_ROLES: Record<string, Role[]> = {
  '/': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'READONLYMANAGER', 'EMPLOYEE'],
  '/companies': ['SUPERADMIN'],
  '/locations': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER'],
  '/employees': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'EMPLOYEE'],
  '/employees/:id': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'EMPLOYEE'],
  '/positions': ['SUPERADMIN', 'COMPANYADMIN'],
  '/users': ['SUPERADMIN', 'COMPANYADMIN'],
  '/shifts': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'READONLYMANAGER', 'EMPLOYEE'],
  '/planning': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'READONLYMANAGER', 'EMPLOYEE'],
  '/availability': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'EMPLOYEE'],
  '/shift-templates': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER'],
  '/blackout-days': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER'],
  '/special-opening-hours': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER'],
  '/languages': ['SUPERADMIN', 'COMPANYADMIN'],
  '/settings': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'READONLYMANAGER', 'EMPLOYEE'],
};

export interface NavItemConfig {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: Role[];
}

export const NAV_ITEMS: NavItemConfig[] = [
  { to: '/', label: 'Dashboard', icon: FiHome, roles: ROUTE_ROLES['/']! },
  { to: '/companies', label: 'Companies', icon: FiLayers, roles: ROUTE_ROLES['/companies']! },
  { to: '/locations', label: 'Locations', icon: FiMapPin, roles: ROUTE_ROLES['/locations']! },
  { to: '/employees', label: 'Employees', icon: FiUsers, roles: ROUTE_ROLES['/employees']! },
  { to: '/positions', label: 'Positions', icon: FiBriefcase, roles: ROUTE_ROLES['/positions']! },
  { to: '/users', label: 'Users', icon: FiUser, roles: ROUTE_ROLES['/users']! },
  { to: '/shifts', label: 'Shifts', icon: FiCalendar, roles: ROUTE_ROLES['/shifts']! },
  { to: '/planning', label: 'Planning', icon: FiClipboard, roles: ROUTE_ROLES['/planning']! },
  { to: '/availability', label: 'Availability', icon: FiCheckCircle, roles: ROUTE_ROLES['/availability']! },
  { to: '/shift-templates', label: 'Shift Templates', icon: FiFileText, roles: ROUTE_ROLES['/shift-templates']! },
  { to: '/blackout-days', label: 'Blackout Days', icon: FiXCircle, roles: ROUTE_ROLES['/blackout-days']! },
  { to: '/special-opening-hours', label: 'Special Hours', icon: FiClock, roles: ROUTE_ROLES['/special-opening-hours']! },
  { to: '/languages', label: 'Languages', icon: FiGlobe, roles: ROUTE_ROLES['/languages']! },
  { to: '/settings', label: 'Settings', icon: FiSettings, roles: ROUTE_ROLES['/settings']! },
];

export function getAllowedRolesForPath(pathname: string): Role[] | undefined {
  const routeKey = Object.keys(ROUTE_ROLES).find((key) => {
    if (key.includes(':')) {
      const pattern = key.replace(/:[^/]+/g, '[^/]+');
      return new RegExp(`^${pattern}$`).test(pathname);
    }
    return key === pathname;
  });
  return routeKey ? ROUTE_ROLES[routeKey] : undefined;
}
