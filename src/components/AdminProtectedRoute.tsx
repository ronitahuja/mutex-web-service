import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAdminStore } from '../store/adminAuthStore';
import { isSessionActive } from '../utils/session';

interface Props { children: React.ReactNode; }

export default function AdminProtectedRoute({ children }: Props) {
  const { token, expiresAt, isAuthenticated } = useAdminStore();
  if (!isSessionActive(isAuthenticated, token, expiresAt)) {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
}
