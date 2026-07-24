import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { useAuthStore } from '../../store/authStore';
import { authService } from '../../services/authService';
import type { User } from '../../types';
import toast from 'react-hot-toast';

interface PasswordCredentialInit { id: string; password: string; name?: string; }
declare class PasswordCredential extends Credential { constructor(data: PasswordCredentialInit); }

export const Login: React.FC = () => {
  const [searchParams] = useSearchParams();
  const isTenantAdmin = searchParams.get('role') === 'tenant-admin';
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email || !password) {
      toast.error('Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const data = isTenantAdmin
        ? await authService.loginTenantAdmin(email, password)
        : await authService.loginRecruiter(email, password);

      const user: User = isTenantAdmin
        ? {
            id: data.userId,
            name: data.name,
            email: data.email,
            role: 'TENANT_ADMIN',
            emailVerified: data.emailVerified,
          }
        : {
            id: data.userId,
            name: data.name,
            companyEmail: data.email,
            companyName: '',
            companyWebsite: '',
            role: 'RECRUITER',
            emailVerified: data.emailVerified,
          };
      setAuth(user, data.token);

      if (typeof PasswordCredential !== 'undefined' && navigator.credentials?.store) {
        const credential = new PasswordCredential({ id: email, password });
        navigator.credentials.store(credential).catch(console.warn);
      }

      toast.success(`Welcome back, ${data.name || 'User'}!`);
      navigate(isTenantAdmin ? '/tenant-admin' : '/recruiter', { replace: true });
    } catch {
      toast.error('Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-left">
        <div className="login-left-inner">
          <Link to="/" className="login-brand">
            <div className="login-brand-icon"><BrandLogo /></div>
            <span className="login-brand-text">mutex</span>
          </Link>
          <div className="login-left-headline">
            <h2 className="login-left-title">
              {isTenantAdmin ? 'Manage your\norganization' : 'Hire smarter\nwith mutex'}
            </h2>
            <p className="login-left-sub">
              {isTenantAdmin
                ? 'Manage recruiters and oversee your organization’s assessment operations.'
                : 'Create real-world assessments and watch candidates solve them in action.'}
            </p>
          </div>
          <div className="login-left-stats">
            <div className="login-stat"><span className="login-stat-num">Live</span><span className="login-stat-label">Interviews</span></div>
            <div className="login-stat-divider" />
            <div className="login-stat"><span className="login-stat-num">AI</span><span className="login-stat-label">Assistant</span></div>
            <div className="login-stat-divider" />
            <div className="login-stat"><span className="login-stat-num">VS Code</span><span className="login-stat-label">Editor</span></div>
          </div>
        </div>
      </div>

      <div className="login-right">
        <div className="login-form-wrap">
          <h1 className="login-title">Welcome back</h1>
          <p className="login-subtitle">
            Sign in to your {isTenantAdmin ? 'tenant admin' : 'recruiter'} account
          </p>

          <form onSubmit={handleSubmit} noValidate className="login-form">
            <div className="lf-field">
              <label className="lf-label" htmlFor="login-email">Company Email</label>
              <input
                id="login-email"
                name="email"
                type="email"
                className="lf-input"
                placeholder="you@company.com"
                value={email}
                onChange={event => setEmail(event.target.value)}
                autoComplete="username"
              />
            </div>

            <div className="lf-field">
              <div className="lf-label-row">
                <label className="lf-label" htmlFor="login-password">Password</label>
                <button type="button" className="lf-forgot">Forgot password?</button>
              </div>
              <div className="lf-input-wrap">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className="lf-input lf-input--padded"
                  placeholder="Enter your password"
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="lf-eye"
                  onClick={() => setShowPassword(value => !value)}
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="lf-submit" disabled={loading} id="login-submit-button">
              {loading
                ? <span className="lf-spinner" />
                : `Sign In as ${isTenantAdmin ? 'Tenant Admin' : 'Recruiter'}`}
            </button>
          </form>

          <p className="login-switch">
            Need an account? <span className="login-switch-link">Contact your administrator</span>
          </p>
        </div>
      </div>
    </div>
  );
};
