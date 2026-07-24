import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Mail, KeyRound, ArrowRight } from 'lucide-react';
import { authService } from '../../services/authService';
import { projectService } from '../../services/projectService';
import { useAuthStore } from '../../store/authStore';
import type { CandidateUser } from '../../types';
import axios from 'axios';
import toast from 'react-hot-toast';

export default function InterviewEntry() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const setAuth = useAuthStore(state => state.setAuth);

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !projectId) return;

    setLoading(true);
    try {
      await authService.sendCandidateOtp(email, projectId);
      toast.success('Verification code sent to your email');
      setStep(2);
    } catch (error: unknown) {
      toast.error(apiErrorMessage(error, 'Failed to send verification code'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp.trim() || !projectId) return;

    setLoading(true);
    try {
      const response = await authService.loginCandidate(email, otp, projectId);

      const candidate: CandidateUser = {
        id: response.userId,
        name: response.name,
        email: response.email,
        role: 'CANDIDATE',
        emailVerified: response.emailVerified
      };
      setAuth(candidate, response.token);

      try {
        const sessions = await projectService.getMyProjects();
        // Only resume sessions that are still ACTIVE for this template
        const existingSession = sessions.find(
          s => s.projectId === projectId && s.status === 'ACTIVE'
        );
        if (existingSession) {
          toast.success('Resuming interview session.');
          navigate(`/candidate/project/${existingSession.id}`, { replace: true });
        } else {
          const newSession = await projectService.createFromTemplate(projectId);
          toast.success('Interview session started. Good luck!');
          navigate(`/candidate/project/${newSession.id}`, { replace: true });
        }
      } catch (projectError: unknown) {
        toast.error('Failed to setup project environment');
        console.error(projectError);
      }
    } catch (error: unknown) {
      toast.error(apiErrorMessage(error, 'Invalid verification code'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-8">
          <div className="flex justify-center mb-8">
            <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
              <KeyRound className="w-6 h-6 text-indigo-600" />
            </div>
          </div>

          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Technical Interview</h2>
            <p className="text-gray-500">
              {step === 1
                ? "Enter your email address to access the challenge."
                : "Enter the verification code sent to your email."}
            </p>
          </div>

          {step === 1 ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-colors"
                    placeholder="candidate@example.com"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading || !email}
                className="w-full flex items-center justify-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'Sending...' : 'Continue'}
                {!loading && <ArrowRight className="ml-2 h-4 w-4" />}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Verification Code</label>
                <input
                  type="text"
                  required
                  value={otp}
                  onChange={e => setOtp(e.target.value)}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-transparent text-center text-lg tracking-widest font-mono"
                  placeholder="000000"
                  maxLength={6}
                />
              </div>
              <button
                type="submit"
                disabled={loading || otp.length < 6}
                className="w-full flex items-center justify-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'Verifying...' : 'Start Interview'}
              </button>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full mt-2 text-sm text-gray-500 hover:text-gray-700"
              >
                Use a different email
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function apiErrorMessage(error: unknown, fallback: string) {
  return axios.isAxiosError<{ message?: string }>(error)
    ? error.response?.data?.message || fallback
    : fallback;
}
