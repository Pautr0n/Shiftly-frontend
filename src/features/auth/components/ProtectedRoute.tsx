import React, { useCallback, useEffect, useRef } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSession } from '../hooks/useSession';
import { getSession } from '../../../services/api';
import type { Role } from '../../../types/api.types';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

// Route to allowed roles mapping (matches Navigation.tsx)
const routeRoles: Record<string, Role[]> = {
  '/': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'READONLYMANAGER', 'EMPLOYEE'],
  '/companies': ['SUPERADMIN'],
  '/locations': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER'],
  '/employees': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'EMPLOYEE'],
  '/employees/:id': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'EMPLOYEE'],
  '/positions': ['SUPERADMIN', 'COMPANYADMIN'],
  '/users': ['SUPERADMIN', 'COMPANYADMIN'],
  '/shifts': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'READONLYMANAGER', 'EMPLOYEE'],
  '/availability': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'EMPLOYEE'],
  '/shift-templates': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER'],
  '/blackout-days': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER'],
  '/special-opening-hours': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER'],
  '/languages': ['SUPERADMIN', 'COMPANYADMIN'],
  '/settings': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'READONLYMANAGER', 'EMPLOYEE'],
};

export function ProtectedRoute({ children }: ProtectedRouteProps): React.ReactElement {
  const { isAuthenticated, session, restoreSession } = useSession();
  const location = useLocation();
  const redirectTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Get allowed roles for current route
  const currentPath = location.pathname;
  // Handle dynamic routes like /employees/:id
  const routeKey = Object.keys(routeRoles).find(key => {
    if (key.includes(':')) {
      const pattern = key.replace(/:[^/]+/g, '[^/]+');
      return new RegExp(`^${pattern}$`).test(currentPath);
    }
    return key === currentPath;
  });
  const allowedRoles = routeKey ? routeRoles[routeKey] : undefined;

  // Fallback: Check storage directly if store says not authenticated but storage has session
  // This handles race conditions where store hasn't initialized yet
  const storageSession = getSession();
  const effectiveIsAuthenticated = isAuthenticated || (storageSession !== null && storageSession.expiresAt > Date.now());
  const effectiveSession = session || storageSession;

  // Sync store from storage when we allowed access via storage session (so child pages see session in store)
  useEffect(() => {
    if (session === null) {
      const stored = getSession();
      if (stored !== null && stored.expiresAt > Date.now()) {
        restoreSession();
      }
    }
  }, [session, restoreSession]);

  // Check if user has wrong role
  // Only check if user is authenticated, route has role restrictions, and user's role is not allowed
  const hasWrongRole = 
    effectiveIsAuthenticated && 
    effectiveSession !== null && 
    allowedRoles !== undefined && 
    allowedRoles.length > 0 && 
    !allowedRoles.includes(effectiveSession.role);
  
  // Only show modal for wrong role (not for unauthenticated users)
  const shouldShowModal = hasWrongRole;

  // Stable redirect handler
  const handleRedirect = useCallback((path: string) => {
    // Clear any pending timer
    if (redirectTimerRef.current) {
      clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
    // Redirect immediately (will cause full page reload, so modal state doesn't matter)
    window.location.href = path;
  }, []);

  const handleModalClose = useCallback(() => {
    // Clear auto-redirect timer
    if (redirectTimerRef.current) {
      clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
    // Redirect to dashboard for wrong role
    handleRedirect('/');
  }, [handleRedirect]);

  // Set up auto-redirect timer when modal should be shown
  // Also cleanup timer when access is granted
  useEffect(() => {
    if (shouldShowModal) {
      // Clear any existing timer
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }

      // Auto-close modal and redirect after delay (redirect to dashboard for wrong role)
      redirectTimerRef.current = setTimeout(() => {
        handleRedirect('/');
      }, 3000); // 3 seconds to read the message
    } else {
      // Cleanup timer when access is granted
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
    }

    // Cleanup on unmount
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
    };
  }, [shouldShowModal, handleRedirect]);

  // If not authenticated (check both store and storage), redirect silently to login (no modal)
  if (!effectiveIsAuthenticated) {
    return <Navigate to="/auth/login" replace />;
  }

  // If user has wrong role, show modal
  if (shouldShowModal) {
    // Use shouldShowModal directly for isOpen to ensure modal shows immediately
    return (
      <>
        <Modal
          isOpen={shouldShowModal}
          onClose={handleModalClose}
          title="Access Denied"
          showCloseButton={true}
          size="md"
          footer={
            <Button onClick={handleModalClose}>
              OK
            </Button>
          }
        >
          <div className="text-center py-4">
            <p className="text-base text-gray-700">
              You do not have permission to access this page. Please log in with a user that has more rights.
            </p>
          </div>
        </Modal>
      </>
    );
  }

  return <>{children}</>;
}
