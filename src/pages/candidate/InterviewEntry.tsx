import React, {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useParams } from 'react-router-dom';
import { KeyRound, ArrowRight, Clock3, AlertTriangle } from 'lucide-react';
import { authService } from '../../services/authService';
import { projectService } from '../../services/projectService';
import { useAuthStore } from '../../store/authStore';
import type { CandidateUser } from '../../types';
import { rememberCandidateInvitation } from '../../utils/session';
import { BrandLogo } from '../../components/BrandLogo';
import {
  getTenantLogoUrl,
  type TenantBranding,
} from '../../services/recruiterBrandingService';
import {
  getTenantThemeStyle,
  normalizeTenantThemeColor,
} from '../../utils/tenantTheme';
import axios from 'axios';
import toast from 'react-hot-toast';

const CandidateEditor = lazy(() => import('./editor/EditorPage')
  .then(module => ({ default: module.EditorPage })));

export default function InterviewEntry() {
  const { invitationToken } = useParams<{ invitationToken: string }>();
  const setAuth = useAuthStore(state => state.setAuth);
  const logout = useAuthStore(state => state.logout);
  const candidateProjectId = useAuthStore(
    state => state.user?.role === 'CANDIDATE'
      ? state.candidateProjectId
      : null,
  );
  const candidateUser = useAuthStore(state => (
    state.user?.role === 'CANDIDATE' ? state.user : null
  ));
  const [projectId, setProjectId] = useState<string | null>(
    candidateProjectId,
  );
  const [workspaceSessionId, setWorkspaceSessionId] =
    useState<string | null>(null);
  const authenticatedCandidate = useAuthStore(
    state => state.isAuthenticated
      && state.user?.role === 'CANDIDATE'
      && Boolean(projectId)
      && state.candidateProjectId === projectId,
  );

  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [setupFailed, setSetupFailed] = useState(false);
  const [linkExpired, setLinkExpired] = useState(!invitationToken);
  const [projectUnavailable, setProjectUnavailable] = useState(false);
  const [checkingInvitation, setCheckingInvitation] = useState(Boolean(invitationToken));
  const [branding, setBranding] = useState<TenantBranding>({
    companyName: '',
    themeColor: normalizeTenantThemeColor(),
  });
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const visibleBranding = authenticatedCandidate && candidateUser
    ? {
        companyName: candidateUser.companyName || '',
        companyLogoKey: candidateUser.companyLogoKey,
        themeColor: normalizeTenantThemeColor(candidateUser.themeColor),
      }
    : branding;
  const tenantLogoUrl = getTenantLogoUrl(visibleBranding.companyLogoKey);
  const visibleTenantLogoUrl = tenantLogoUrl !== failedLogoUrl
    ? tenantLogoUrl
    : undefined;
  const companyName =
    visibleBranding.companyName?.trim() || 'Organization';
  const invitationCheckPending =
    checkingInvitation && !authenticatedCandidate;

  useEffect(() => {
    let cancelled = false;
    if (!invitationToken) {
      return () => {
        cancelled = true;
      };
    }

    rememberCandidateInvitation(invitationToken);
    if (authenticatedCandidate) {
      return () => {
        cancelled = true;
      };
    }

    authService.checkCandidateInvitation(invitationToken)
      .then(status => {
        if (!cancelled) {
          setBranding({
            companyName: status.companyName || '',
            companyLogoKey: status.companyLogoKey,
            themeColor: normalizeTenantThemeColor(status.themeColor),
          });
          if (!status.ready) {
            setProjectUnavailable(true);
          }
        }
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (isExpiredInterviewError(error)) {
          setLinkExpired(true);
        } else if (isProjectUnavailableError(error)) {
          setProjectUnavailable(true);
        } else {
          toast.error(apiErrorMessage(
            error,
            'The interview invitation could not be checked.',
          ));
        }
      })
      .finally(() => {
        if (!cancelled) setCheckingInvitation(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    authenticatedCandidate,
    candidateUser,
    invitationToken,
  ]);

  const openWorkspace = useCallback(async (targetProjectId: string) => {
    const session = await projectService.createFromTemplate(targetProjectId);
    if (session.status === 'ACTIVE') {
      toast.success('Interview workspace is ready. Good luck!');
      setWorkspaceSessionId(session.id);
      return true;
    }
    if (session.status === 'EXPIRED' || session.remainingSeconds <= 0) {
      setLinkExpired(true);
    } else {
      toast.error('This interview has already been completed.');
    }
    return false;
  }, []);

  const autoResumeAttemptedRef = useRef(false);
  useEffect(() => {
    if (
      invitationCheckPending
      || !authenticatedCandidate
      || !projectId
      || workspaceSessionId
      || autoResumeAttemptedRef.current
    ) {
      return;
    }

    autoResumeAttemptedRef.current = true;
    setLoading(true);
    void openWorkspace(projectId)
      .catch((error: unknown) => {
        if (isExpiredInterviewError(error)) {
          setLinkExpired(true);
        } else if (isProjectUnavailableError(error)) {
          setProjectUnavailable(true);
        } else {
          toast.error(apiErrorMessage(
            error,
            'The interview workspace could not be resumed.',
          ));
        }
      })
      .finally(() => setLoading(false));
  }, [
    authenticatedCandidate,
    invitationCheckPending,
    openWorkspace,
    projectId,
    workspaceSessionId,
  ]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invitationToken) return;

    setLoading(true);
    setProjectUnavailable(false);
    try {
      await authService.sendCandidateOtp(invitationToken);
      toast.success('Verification code sent to your email');
      setStep(2);
    } catch (error: unknown) {
      if (isExpiredInterviewError(error)) {
        setLinkExpired(true);
      } else if (isProjectUnavailableError(error)) {
        setProjectUnavailable(true);
      } else {
        toast.error(apiErrorMessage(error, 'Failed to send verification code'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!authenticatedCandidate && !otp.trim()) || !invitationToken) return;

    setLoading(true);
    try {
      let targetProjectId = projectId;
      if (!authenticatedCandidate) {
        const response = await authService.loginCandidate(invitationToken, otp);

        const candidate: CandidateUser = {
          id: response.userId,
          name: response.name,
          email: response.email,
          role: 'CANDIDATE',
          emailVerified: response.emailVerified,
          tenantId: response.tenantId,
          companyName: response.companyName,
          companyLogoKey: response.companyLogoKey,
          themeColor: normalizeTenantThemeColor(response.themeColor),
        };
        targetProjectId = response.projectId;
        setProjectId(response.projectId);
        setAuth(candidate, response.token, response.projectId);
      }
      if (!targetProjectId) {
        throw new Error('The invitation did not resolve to a project');
      }

      try {
        autoResumeAttemptedRef.current = true;
        await openWorkspace(targetProjectId);
      } catch (projectError: unknown) {
        if (isExpiredInterviewError(projectError)) {
          setLinkExpired(true);
        } else if (isProjectUnavailableError(projectError)) {
          setProjectUnavailable(true);
        } else if (isCandidateVerificationRequiredError(projectError)) {
          logout();
          setProjectId(null);
          setOtp('');
          setStep(1);
          setSetupFailed(false);
          toast.error('Start the test again to request a new verification code.');
        } else {
          setSetupFailed(true);
          toast.error(apiErrorMessage(
            projectError,
            'Project setup failed. Select Retry project setup.',
          ));
        }
      }
    } catch (error: unknown) {
      if (isExpiredInterviewError(error)) {
        setLinkExpired(true);
      } else if (isProjectUnavailableError(error)) {
        setProjectUnavailable(true);
      } else {
        toast.error(apiErrorMessage(error, 'Invalid verification code'));
      }
    } finally {
      setLoading(false);
    }
  };

  if (workspaceSessionId) {
    return (
      <Suspense
        fallback={(
          <div className="route-loader" role="status" aria-live="polite">
            <span aria-hidden="true" />
            <strong>Loading interview workspace…</strong>
          </div>
        )}
      >
        <CandidateEditor sessionId={workspaceSessionId} />
      </Suspense>
    );
  }

  return (
    <div
      className="candidate-entry-page min-h-screen bg-gray-50 flex items-center justify-center p-4"
      style={getTenantThemeStyle(visibleBranding.themeColor)}
    >
      <div className="max-w-md w-full bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-8">
          <div className="candidate-entry-brand">
            {visibleTenantLogoUrl ? (
              <img
                src={visibleTenantLogoUrl}
                alt={`${companyName} logo`}
                className="candidate-entry-brand-logo"
                onError={() => setFailedLogoUrl(tenantLogoUrl || null)}
              />
            ) : (
              <BrandLogo className="candidate-entry-brand-logo" />
            )}
            <span>{companyName}</span>
          </div>
          <div className="flex justify-center mb-8">
            <div className="candidate-entry-icon w-12 h-12 rounded-full flex items-center justify-center">
              {linkExpired
                ? <Clock3 className="w-6 h-6" />
                : projectUnavailable
                  ? <AlertTriangle className="w-6 h-6" />
                : <KeyRound className="w-6 h-6" />}
            </div>
          </div>

          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {linkExpired
                ? 'Interview link expired'
                : projectUnavailable
                  ? 'Interview setup unavailable'
                  : 'Technical Interview'}
            </h2>
            <p className="text-gray-500">
              {linkExpired
                ? 'This invitation is invalid, revoked, or its allotted interview time has ended.'
                : projectUnavailable
                  ? 'This interview cannot be started because its project setup is incomplete.'
                : invitationCheckPending
                  ? 'Checking whether this interview is ready to begin.'
                : authenticatedCandidate
                ? 'Your email is verified. Continue to prepare your interview workspace.'
                : step === 1
                ? 'Start the test to receive a verification code at the email address this invitation was sent to.'
                : "Enter the verification code sent to your email."}
            </p>
          </div>

          {invitationCheckPending ? (
            <div
              role="status"
              className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-center text-sm text-gray-600"
            >
              Checking interview availability...
            </div>
          ) : linkExpired ? (
            <div
              role="alert"
              className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm text-amber-900"
            >
              Contact the recruiter if you believe you need a new interview invitation.
            </div>
          ) : projectUnavailable ? (
            <div
              role="alert"
              className="candidate-entry-notice rounded-lg px-4 py-3 text-center text-sm"
            >
              Please contact the recruiter. They need to save the challenge again and finish
              preparing its code index before you can attempt it.
            </div>
          ) : step === 1 ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <button
                type="submit"
                disabled={loading || !invitationToken}
                className="candidate-entry-primary w-full min-h-12 flex items-center justify-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-white focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'Sending code...' : 'Start test'}
                {!loading && <ArrowRight className="ml-2 h-4 w-4" />}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              {!authenticatedCandidate && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Verification Code</label>
                  <input
                    type="text"
                    required
                    value={otp}
                    onChange={e => setOtp(e.target.value)}
                    className="candidate-entry-input block w-full min-h-12 px-3 py-2 border border-gray-300 rounded-lg focus:border-transparent text-center text-lg tracking-widest font-mono"
                    placeholder="000000"
                    maxLength={6}
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={loading || (!authenticatedCandidate && otp.length < 6)}
                className="candidate-entry-primary w-full min-h-12 flex items-center justify-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-white focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading
                  ? (authenticatedCandidate ? 'Preparing...' : 'Verifying...')
                  : setupFailed
                    ? 'Retry project setup'
                    : authenticatedCandidate
                      ? 'Continue Interview'
                      : 'Start Interview'}
              </button>
              {!authenticatedCandidate && (
                <button
                  type="button"
                  onClick={() => {
                    setOtp('');
                    setSetupFailed(false);
                    setStep(1);
                  }}
                  className="w-full mt-2 text-sm text-gray-500 hover:text-gray-700"
                >
                  Request a new code
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

interface InterviewApiError {
  code?: string;
  message?: string;
}

function apiErrorMessage(error: unknown, fallback: string) {
  return axios.isAxiosError<InterviewApiError>(error)
    ? error.response?.data?.message || fallback
    : fallback;
}

function isExpiredInterviewError(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 410;
}

function isProjectUnavailableError(error: unknown) {
  return axios.isAxiosError<InterviewApiError>(error)
    && error.response?.data?.code === 'CANDIDATE_PROJECT_NOT_READY';
}

function isCandidateVerificationRequiredError(error: unknown) {
  if (!axios.isAxiosError<InterviewApiError>(error) || error.response?.status !== 403) {
    return false;
  }
  return error.response.data?.code === 'CANDIDATE_VERIFICATION_REQUIRED'
    || error.response.data?.message === 'Candidate access is not active'
    || error.response.data?.message === 'Verify this interview invitation before continuing.';
}
