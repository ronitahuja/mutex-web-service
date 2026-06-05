import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAdminStore } from '../store/adminAuthStore';

interface Props { children: React.ReactNode; }

export default function AdminProtectedRoute({ children }: Props) {
  const { isAuthenticated } = useAdminStore();
  if (!isAuthenticated) return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
}
