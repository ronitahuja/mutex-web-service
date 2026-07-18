import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import { LandingPage } from './pages/auth/LandingPage';
import { Login } from './pages/auth/Login';
import { SignupPractice } from './pages/auth/SignupPractice';
import { PracticeDashboard } from './pages/practice/Dashboard';
import { EditorPage } from './pages/practice/editor/EditorPage';
import InterviewEntry from './pages/practice/InterviewEntry';
import RecruiterDashboard from './pages/recruiter/Dashboard';

import ProjectSettings from './pages/recruiter/ProjectSettings';
import TenantAdminDashboard from './pages/tenant-admin/TenantAdminDashboard';
import TenantAdminOnboarding from './pages/tenant-admin/TenantAdminOnboarding';
import AdminDashboard from './pages/admin/AdminDashboard';
import TemplateEditor from './pages/admin/TemplateEditor';
import AdminLogin from './pages/admin/AdminLogin';
import AdminProtectedRoute from './components/AdminProtectedRoute';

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
        <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup/practice" element={<SignupPractice />} />
            
            <Route path="/practice" element={<PracticeDashboard />} />
            <Route path="/practice/project/:id" element={<EditorPage />} />
            <Route path="/interview/:projectId" element={<InterviewEntry />} />
            
            <Route path="/recruiter" element={<RecruiterDashboard />} />

            <Route path="/recruiter/projects/:id/settings" element={<ProjectSettings />} />

            <Route path="/tenant-admin" element={<TenantAdminDashboard />} />
            <Route path="/tenant-admin/onboard" element={<TenantAdminOnboarding />} />

            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminProtectedRoute><AdminDashboard /></AdminProtectedRoute>} />
            <Route path="/admin/templates/:id" element={<AdminProtectedRoute><TemplateEditor /></AdminProtectedRoute>} />
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <Toaster position="top-center" />
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
