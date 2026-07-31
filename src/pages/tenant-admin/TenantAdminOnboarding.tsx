import React, { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { tenantAdminService } from '../../services/tenantAdminService';
import { Eye, EyeOff } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import toast from 'react-hot-toast';
import { getApiErrorMessage } from '../../utils/apiError';

type OnboardingAccountType = 'tenant-admin' | 'recruiter';

export default function TenantAdminOnboarding({
  accountType = 'tenant-admin',
}: {
  accountType?: OnboardingAccountType;
}) {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const isRecruiter = accountType === 'recruiter';
  const accountLabel = isRecruiter ? 'Recruiter' : 'Organization Admin';
  const loginRole = isRecruiter ? 'recruiter' : 'tenant-admin';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!token) {
    return (
      <div className="login-page">
        <div className="login-left">
          <div className="login-left-inner">
            <Link to="/" className="login-brand">
              <div className="login-brand-icon"><BrandLogo /></div>
              <span className="login-brand-text">Mutex</span>
            </Link>
            <div className="login-left-headline">
              <h2 className="login-left-title">Invalid Link</h2>
              <p className="login-left-sub">This invitation link is incomplete. Please use the link from your email.</p>
            </div>
          </div>
        </div>
        <div className="login-right">
          <div className="login-form-wrap">
            <h1 className="login-title">Link Expired or Invalid</h1>
            <p className="login-subtitle">Please contact your administrator to get a new invitation.</p>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      toast.error('Password is required');
      return;
    }
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await tenantAdminService.onboard({ token, password });
      toast.success('Password set successfully! You can now log in.');
      navigate(`/login?role=${loginRole}`);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to complete onboarding'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* Left panel — branding */}
      <div className="login-left">
        <div className="login-left-inner">
          <Link to="/" className="login-brand">
            <div className="login-brand-icon"><BrandLogo /></div>
            <span className="login-brand-text">Mutex</span>
          </Link>
          <div className="login-left-headline">
            <h2 className="login-left-title">{'Welcome to\nMutex'}</h2>
            <p className="login-left-sub">
              You've been invited as a {accountLabel}. Set your password
              below to activate your account and access your workspace.
            </p>
          </div>
          <div className="login-left-stats">
            <div className="login-stat"><span className="login-stat-num">{isRecruiter ? 'Create' : 'Manage'}</span><span className="login-stat-label">{isRecruiter ? 'Challenges' : 'Recruiters'}</span></div>
            <div className="login-stat-divider" />
            <div className="login-stat"><span className="login-stat-num">{isRecruiter ? 'Invite' : 'Brand'}</span><span className="login-stat-label">{isRecruiter ? 'Candidates' : 'Workspace'}</span></div>
            <div className="login-stat-divider" />
            <div className="login-stat"><span className="login-stat-num">Track</span><span className="login-stat-label">{isRecruiter ? 'Interviews' : 'Accounts'}</span></div>
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="login-right">
        <div className="login-form-wrap">
          <h1 className="login-title">Set Your Password</h1>
          <p className="login-subtitle">Create a secure password to activate your {accountLabel} account.</p>

          <form onSubmit={handleSubmit} noValidate className="login-form">
            {/* New Password */}
            <div className="lf-field">
              <label className="lf-label" htmlFor="onboard-password">New Password</label>
              <div className="lf-input-wrap">
                <input
                  id="onboard-password"
                  type={showPassword ? 'text' : 'password'}
                  className="lf-input lf-input--padded"
                  placeholder="Must be at least 8 characters"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="lf-eye"
                  onClick={() => setShowPassword(v => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="lf-field">
              <label className="lf-label" htmlFor="onboard-confirm">Confirm Password</label>
              <div className="lf-input-wrap">
                <input
                  id="onboard-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  className="lf-input lf-input--padded"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="lf-eye"
                  onClick={() => setShowConfirm(v => !v)}
                  aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="lf-submit"
              disabled={loading}
              id="onboard-submit-button"
            >
              {loading
                ? <span className="lf-spinner" />
                : 'Activate Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
