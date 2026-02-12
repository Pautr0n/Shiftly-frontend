import React from 'react';
import { Navigate } from 'react-router-dom';
import { Role } from '../../../services/api';
import { useSession } from '../hooks/useSession';

interface RoleGuardProps {
  allowed: Role[];
  children: React.ReactNode;
}

export function RoleGuard({ allowed, children }: RoleGuardProps): React.ReactElement {
  const { isAuthenticated, session } = useSession();

  if (!isAuthenticated) {
    return <Navigate to='/auth/login' replace />;
  }

  if (!session || !allowed.includes(session.role)) {
    return <Navigate to='/forbidden' replace />;
  }

  return <>{children}</>;
}
