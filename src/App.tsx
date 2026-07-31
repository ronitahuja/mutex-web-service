import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import AdminProtectedRoute from './components/AdminProtectedRoute';
import { BrowserIdentity } from './components/BrowserIdentity';
import {
  AccountProtectedRoute,
  AccountPublicOnlyRoute,
  AdminPublicOnlyRoute,
  CandidateProtectedRoute,
  SessionLifecycle,
} from './components/AuthRoutes';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { isTenantHost } from './utils/tenantHost';

const LandingPage = lazy(() => import('./pages/auth/LandingPage')
  .then(module => ({ default: module.LandingPage })));
const Login = lazy(() => import('./pages/auth/Login')
  .then(module => ({ default: module.Login })));
const TenantAccessUnavailable = lazy(
  () => import('./pages/auth/TenantAccessUnavailable')
    .then(module => ({ default: module.TenantAccessUnavailable })),
);
const EditorPage = lazy(() => import('./pages/candidate/editor/EditorPage')
  .then(module => ({ default: module.EditorPage })));
const InterviewEntry = lazy(() => import('./pages/candidate/InterviewEntry'));
const CandidateCompletion = lazy(
  () => import('./pages/candidate/CandidateCompletion'),
);
const RecruiterDashboard = lazy(() => import('./pages/recruiter/Dashboard'));
const ResourceLibrary = lazy(() => import('./pages/recruiter/ResourceLibrary')
  .then(module => ({ default: module.ResourceLibrary })));
const ProjectSettings = lazy(() => import('./pages/recruiter/ProjectSettings'));
const TenantAdminDashboard = lazy(() => import('./pages/tenant-admin/TenantAdminDashboard'));
const TenantAdminOnboarding = lazy(() => import('./pages/tenant-admin/TenantAdminOnboarding'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const PublicRoot = () => (
  isTenantHost()
    ? <Navigate to="/login" replace />
    : <AccountPublicOnlyRoute><LandingPage /></AccountPublicOnlyRoute>
);

const TenantLogin = () => (
  isTenantHost()
    ? <AccountPublicOnlyRoute><Login /></AccountPublicOnlyRoute>
    : <Navigate to="/" replace />
);

const PlatformAdminLogin = () => (
  isTenantHost()
    ? <Navigate to="/login" replace />
    : <AdminPublicOnlyRoute><AdminLogin /></AdminPublicOnlyRoute>
);

const PlatformAdmin = () => (
  isTenantHost()
    ? <Navigate to="/login" replace />
    : <AdminProtectedRoute><AdminDashboard /></AdminProtectedRoute>
);

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <BrowserIdentity />
        <SessionLifecycle />
        <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
          <Suspense
            fallback={(
              <div className="route-loader" role="status" aria-live="polite">
                <span aria-hidden="true" />
                <strong>Loading Mutex…</strong>
              </div>
            )}
          >
            <Routes>
              <Route path="/" element={<PublicRoot />} />
              <Route path="/login" element={<TenantLogin />} />
              <Route path="/access-unavailable" element={<TenantAccessUnavailable />} />

              <Route
                path="/candidate/project/:id"
                element={(
                  <CandidateProtectedRoute>
                    <EditorPage />
                  </CandidateProtectedRoute>
                )}
              />
              <Route
                path="/interview/completed"
                element={<CandidateCompletion />}
              />
              <Route path="/interview/:invitationToken" element={<InterviewEntry />} />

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
              <Route path="/tenant-admin/onboard" element={<TenantAdminOnboarding accountType="tenant-admin" />} />
              <Route path="/recruiter/onboard" element={<TenantAdminOnboarding accountType="recruiter" />} />

              <Route path="/admin/login" element={<PlatformAdminLogin />} />
              <Route path="/admin" element={<PlatformAdmin />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
          <Toaster position="top-center" />
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
