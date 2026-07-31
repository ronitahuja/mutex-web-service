import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { useAuthStore } from '../../store/authStore';
import { authService } from '../../services/authService';
import type { User } from '../../types';
import toast from 'react-hot-toast';
import {
  publicService,
  type PublicTenantContext,
} from '../../services/publicService';
import { getTenantLogoUrl } from '../../services/tenantAdminService';
import { getTenantThemeStyle } from '../../utils/tenantTheme';
import { getApiErrorMessage } from '../../utils/apiError';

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
  const [tenantContext, setTenantContext] =
    useState<PublicTenantContext | null>(null);
  const [tenantContextError, setTenantContextError] = useState(false);

  useEffect(() => {
    let active = true;
    publicService.getTenantContext()
      .then(context => {
        if (active) setTenantContext(context);
      })
      .catch(() => {
        if (active) setTenantContextError(true);
      });
    return () => {
      active = false;
    };
  }, []);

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
            tenantId: data.tenantId || '',
            name: data.name,
            email: data.email,
            role: 'TENANT_ADMIN',
            emailVerified: data.emailVerified,
            phoneVerified: data.phoneVerified ?? false,
          }
        : {
            id: data.userId,
            tenantId: data.tenantId || '',
            name: data.name,
            companyEmail: data.email,
            companyName: data.companyName || '',
            companyLogoKey: data.companyLogoKey,
            themeColor: data.themeColor,
            companyWebsite: '',
            role: 'RECRUITER',
            emailVerified: data.emailVerified,
            phoneVerified: data.phoneVerified ?? false,
          };
      setAuth(user, data.token);

      if (typeof PasswordCredential !== 'undefined' && navigator.credentials?.store) {
        const credential = new PasswordCredential({ id: email, password });
        navigator.credentials.store(credential).catch(console.warn);
      }

      toast.success(`Welcome back, ${data.name || 'User'}!`);
      navigate(isTenantAdmin ? '/tenant-admin' : '/recruiter', { replace: true });
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Invalid email or password'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="login-page"
      style={getTenantThemeStyle(tenantContext?.themeColor)}
    >
      <div className="login-left">
        <div className="login-left-inner">
          <Link to="/" className="login-brand">
            <div className="login-brand-icon">
              {getTenantLogoUrl(tenantContext?.companyLogoKey)
                ? (
                    <img
                      src={getTenantLogoUrl(tenantContext?.companyLogoKey)}
                      alt=""
                    />
                  )
                : <BrandLogo />}
            </div>
            <span className="login-brand-text">
              {tenantContext?.companyName || 'Organization'}
            </span>
          </Link>
          <div className="login-left-headline">
            <h2 className="login-left-title">
              {isTenantAdmin ? 'Manage your\norganization' : 'Hire smarter\nwith Mutex'}
            </h2>
            <p className="login-left-sub">
              {isTenantAdmin
                ? 'Manage your hiring team and keep every assessment experience consistent.'
                : 'Create realistic assessments and see how candidates actually solve problems.'}
            </p>
          </div>
          <div className="login-left-stats">
            <div className="login-stat"><span className="login-stat-num">Real</span><span className="login-stat-label">Work</span></div>
            <div className="login-stat-divider" />
            <div className="login-stat"><span className="login-stat-num">AI</span><span className="login-stat-label">Insight</span></div>
            <div className="login-stat-divider" />
            <div className="login-stat"><span className="login-stat-num">Clear</span><span className="login-stat-label">Evidence</span></div>
          </div>
        </div>
      </div>

      <div className="login-right">
        <div className="login-form-wrap">
          <Link
            to="/"
            className="login-mobile-brand"
            aria-label={`${tenantContext?.companyName || 'Organization'} home`}
          >
            <span className="login-mobile-brand-icon">
              {getTenantLogoUrl(tenantContext?.companyLogoKey)
                ? (
                    <img
                      src={getTenantLogoUrl(tenantContext?.companyLogoKey)}
                      alt=""
                    />
                  )
                : <BrandLogo />}
            </span>
            <span>{tenantContext?.companyName || 'Organization'}</span>
          </Link>

          <h1 className="login-title">Welcome back</h1>
          <p className="login-subtitle">
            Sign in to {tenantContext?.companyName || 'your organization'} as a{' '}
            {isTenantAdmin ? 'organization administrator' : 'recruiter'}
          </p>

          {tenantContextError && (
            <div className="login-tenant-error" role="alert">
              This organization workspace is unavailable. Check the web
              address or contact your organization administrator.
            </div>
          )}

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
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="lf-submit"
              disabled={loading || tenantContextError || !tenantContext}
              id="login-submit-button"
            >
              {loading
                ? <span className="lf-spinner" />
                : `Sign In as ${isTenantAdmin ? 'Organization Admin' : 'Recruiter'}`}
            </button>
          </form>

          <p className="login-switch">
            Need an account? <a className="login-switch-link" href="/#contact">Contact us</a>
          </p>
        </div>
      </div>
    </div>
  );
};
