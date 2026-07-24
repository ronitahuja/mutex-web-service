import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import { LandingPage } from './pages/auth/LandingPage';
import { Login } from './pages/auth/Login';
import { EditorPage } from './pages/candidate/editor/EditorPage';
import InterviewEntry from './pages/candidate/InterviewEntry';
import RecruiterDashboard from './pages/recruiter/Dashboard';
import { ResourceLibrary } from './pages/recruiter/ResourceLibrary';

import ProjectSettings from './pages/recruiter/ProjectSettings';
import TenantAdminDashboard from './pages/tenant-admin/TenantAdminDashboard';
import TenantAdminOnboarding from './pages/tenant-admin/TenantAdminOnboarding';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminLogin from './pages/admin/AdminLogin';
import AdminProtectedRoute from './components/AdminProtectedRoute';
import { BrowserIdentity } from './components/BrowserIdentity';
import {
  AccountProtectedRoute,
  AccountPublicOnlyRoute,
  AdminPublicOnlyRoute,
  SessionLifecycle,
} from './components/AuthRoutes';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <BrowserIdentity />
        <SessionLifecycle />
        <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
          <Routes>
            <Route path="/" element={<AccountPublicOnlyRoute><LandingPage /></AccountPublicOnlyRoute>} />
            <Route path="/login" element={<AccountPublicOnlyRoute><Login /></AccountPublicOnlyRoute>} />

            <Route
              path="/candidate/project/:id"
              element={(
                <AccountProtectedRoute allowedRoles={['CANDIDATE']} unauthenticatedTo="/">
                  <EditorPage />
                </AccountProtectedRoute>
              )}
            />
            <Route path="/interview/:projectId" element={<InterviewEntry />} />
            
            <Route
              path="/recruiter"
              element={(
                <AccountProtectedRoute allowedRoles={['RECRUITER']} unauthenticatedTo="/login?role=recruiter">
                  <RecruiterDashboard />
                </AccountProtectedRoute>
              )}
            />

            <Route
              path="/recruiter/projects/:id/settings"
              element={(
                <AccountProtectedRoute allowedRoles={['RECRUITER']} unauthenticatedTo="/login?role=recruiter">
                  <ProjectSettings />
                </AccountProtectedRoute>
              )}
            />
            <Route
              path="/recruiter/skills"
              element={(
                <AccountProtectedRoute allowedRoles={['RECRUITER']} unauthenticatedTo="/login?role=recruiter">
                  <ResourceLibrary type="skill" />
                </AccountProtectedRoute>
              )}
            />
            <Route
              path="/recruiter/mcp-tools"
              element={(
                <AccountProtectedRoute allowedRoles={['RECRUITER']} unauthenticatedTo="/login?role=recruiter">
                  <ResourceLibrary type="mcpTool" />
                </AccountProtectedRoute>
              )}
            />

            <Route
              path="/tenant-admin"
              element={(
                <AccountProtectedRoute allowedRoles={['TENANT_ADMIN']} unauthenticatedTo="/login?role=tenant-admin">
                  <TenantAdminDashboard />
                </AccountProtectedRoute>
              )}
            />
            <Route path="/tenant-admin/onboard" element={<TenantAdminOnboarding />} />

            <Route path="/admin/login" element={<AdminPublicOnlyRoute><AdminLogin /></AdminPublicOnlyRoute>} />
            <Route path="/admin" element={<AdminProtectedRoute><AdminDashboard /></AdminProtectedRoute>} />
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <Toaster position="top-center" />
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
