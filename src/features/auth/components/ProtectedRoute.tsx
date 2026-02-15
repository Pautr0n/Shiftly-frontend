import React, { useCallback, useEffect, useRef } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSession } from '../hooks/useSession';
import { useEffectiveSession } from '../hooks/useEffectiveSession';
import { getSession } from '@/services/api';
import { getAllowedRolesForPath } from '@/config/routes.config';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps): React.ReactElement {
  const { session: storeSession, restoreSession } = useSession();
  const { session: effectiveSession, isAuthenticated: effectiveIsAuthenticated } = useEffectiveSession();
  const location = useLocation();
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentPath = location.pathname;
  const allowedRoles = getAllowedRolesForPath(currentPath);

  // Only restore session from storage when storage has valid session but store is not hydrated yet (e.g. after refresh).
  // Do NOT call restoreSession when store already has session – it would set a new object reference and cause an infinite loop.
  useEffect(() => {
    const stored = getSession();
    const storageValid = stored !== null && stored.expiresAt > Date.now();
    if (storageValid && storeSession === null) {
      restoreSession();
    }
  }, [storeSession, restoreSession]);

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
