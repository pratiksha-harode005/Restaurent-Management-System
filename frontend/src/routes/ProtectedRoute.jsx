import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ROLES } from '../utils/constants';

const ROLE_HOME_PATHS = {
  [ROLES.ADMIN]: '/admin',
  [ROLES.MANAGER]: '/manager',
  [ROLES.KITCHEN]: '/kitchen',
  [ROLES.RECEPTIONIST]: '/receptionist',
  [ROLES.WAITER]: '/waiter',
  [ROLES.CUSTOMER]: '/'
};

export const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { isAuthenticated, currentUser, role } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    // Redirect to login with redirect path
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  // If specific roles are required, verify access
  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    return <Navigate to={ROLE_HOME_PATHS[role] || '/'} replace />;
  }

  return children;
};

export default ProtectedRoute;
