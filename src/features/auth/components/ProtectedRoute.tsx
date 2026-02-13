import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSession } from '../hooks/useSession';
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
  '/locations': ['COMPANYADMIN', 'SHIFTMANAGER'],
  '/employees': ['COMPANYADMIN', 'SHIFTMANAGER', 'EMPLOYEE'],
  '/employees/:id': ['COMPANYADMIN', 'SHIFTMANAGER', 'EMPLOYEE'],
  '/positions': ['COMPANYADMIN'],
  '/users': ['COMPANYADMIN'],
  '/shifts': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'READONLYMANAGER', 'EMPLOYEE'],
  '/availability': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'EMPLOYEE'],
  '/shift-templates': ['COMPANYADMIN', 'SHIFTMANAGER'],
  '/blackout-days': ['COMPANYADMIN', 'SHIFTMANAGER'],
  '/special-opening-hours': ['COMPANYADMIN', 'SHIFTMANAGER'],
  '/languages': ['COMPANYADMIN'],
  '/settings': ['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'READONLYMANAGER', 'EMPLOYEE'],
};

export function ProtectedRoute({ children }: ProtectedRouteProps): React.ReactElement {
  const { isAuthenticated, session } = useSession();
  const location = useLocation();
  const hasShownModal = useRef<string | null>(null);
  const redirectTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [showModal, setShowModal] = useState(false);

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

  // Check if user has wrong role
  const hasWrongRole = session && allowedRoles && !allowedRoles.includes(session.role);
  const shouldBlock = !isAuthenticated || hasWrongRole;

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

  // Initialize modal state immediately if should block
  useEffect(() => {
    if (shouldBlock && hasShownModal.current !== currentPath) {
      hasShownModal.current = currentPath;
      setShowModal(true);
    }
  }, [shouldBlock, currentPath]);

  // Set up auto-redirect timer when modal is shown
  useEffect(() => {
    if (showModal && shouldBlock) {
      // Clear any existing timer
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }

      // Auto-close modal and redirect after delay
      const redirectPath = !isAuthenticated ? '/auth/login' : '/';
      redirectTimerRef.current = setTimeout(() => {
        handleRedirect(redirectPath);
      }, 3000); // 3 seconds to read the message

      // Cleanup on unmount
      return () => {
        if (redirectTimerRef.current) {
          clearTimeout(redirectTimerRef.current);
          redirectTimerRef.current = null;
        }
      };
    }
  }, [showModal, shouldBlock, isAuthenticated, handleRedirect]);

  const handleModalClose = useCallback(() => {
    const redirectPath = !isAuthenticated ? '/auth/login' : '/';
    // Clear auto-redirect timer
    if (redirectTimerRef.current) {
      clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
    handleRedirect(redirectPath);
  }, [isAuthenticated, handleRedirect]);

  // Block access if should block
  if (shouldBlock) {
    return (
      <>
        <Modal
          isOpen={showModal}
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

  // Reset modal state when access is granted
  if (!shouldBlock && showModal) {
    setShowModal(false);
    if (redirectTimerRef.current) {
      clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
    hasShownModal.current = null;
  }

  return <>{children}</>;
}
