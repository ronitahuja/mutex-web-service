import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { useAuthStore } from '../../store/authStore';
import { authService } from '../../services/authService';
import type { PracticeUser } from '../../types';
import toast from 'react-hot-toast';

interface PasswordCredentialInit { id: string; password: string; name?: string; }
declare class PasswordCredential extends Credential { constructor(data: PasswordCredentialInit); }

export const Login: React.FC = () => {
  const [searchParams] = useSearchParams();
  const role = searchParams.get('role') || 'practice';
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const isPractice = role === 'practice';
  const isRecruiter = role === 'recruiter';
  const isTenantAdmin = role === 'tenant-admin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { toast.error('Please fill in all fields'); return; }
    setLoading(true);
    try {
      let data;
      if (isPractice) {
        data = await authService.loginPractice(email, password);
      } else if (isRecruiter) {
        data = await authService.loginRecruiter(email, password);
      } else {
        data = await authService.loginTenantAdmin(email, password);
      }

      const user = {
        id: data.userId,
        name: data.name,
        email: data.email,
        role: data.role as 'PRACTICE' | 'RECRUITER' | 'TENANT_ADMIN',
        emailVerified: data.emailVerified,
      } as PracticeUser;
      setAuth(user, data.token);
      
      // Explicitly tell the browser to save the password using the Credential Management API
      if (typeof PasswordCredential !== 'undefined' && navigator.credentials?.store) {
        const cred = new PasswordCredential({ id: email, password });
        navigator.credentials.store(cred).catch(console.warn);
      }

      toast.success(`Welcome back, ${data.name || 'User'}!`);
      if (isPractice) navigate('/practice');
      else if (isRecruiter) navigate('/recruiter');
      else navigate('/tenant-admin');
    } catch {
      toast.error('Invalid email or password');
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
            <span className="login-brand-text">mutex</span>
          </Link>
          <div className="login-left-headline">
            <h2 className="login-left-title">
              {isPractice ? 'Level up your\ncoding skills' : isRecruiter ? 'Hire smarter\nwith mutex' : 'Manage your\norganization'}
            </h2>
            <p className="login-left-sub">
              {isPractice
                ? 'Debug real codebases, get AI guidance, and prove what you can do.'
                : isRecruiter 
                  ? 'Create real-world assessments and watch candidates in action.'
                  : 'Manage your recruiters and oversee all operations.'}
            </p>
          </div>
          <div className="login-left-stats">
            <div className="login-stat"><span className="login-stat-num">8+</span><span className="login-stat-label">Challenges</span></div>
            <div className="login-stat-divider" />
            <div className="login-stat"><span className="login-stat-num">AI</span><span className="login-stat-label">Assistant</span></div>
            <div className="login-stat-divider" />
            <div className="login-stat"><span className="login-stat-num">VS Code</span><span className="login-stat-label">Editor</span></div>
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="login-right">
        <div className="login-form-wrap">
          {/* Role switcher — hidden for tenant admin (accessed via direct URL only) */}
          {!isTenantAdmin && (
            <div className="login-role-switch">
              <Link
                to="/login?role=practice"
                className={`login-role-btn${isPractice ? ' login-role-btn--active' : ''}`}
                id="login-role-practice"
              >
                Practice
              </Link>
              <Link
                to="/login?role=recruiter"
                className={`login-role-btn${isRecruiter ? ' login-role-btn--active' : ''}`}
                id="login-role-recruiter"
              >
                Recruiter
              </Link>
            </div>
          )}

          <h1 className="login-title">Welcome back</h1>
          <p className="login-subtitle">
            {isPractice ? 'Sign in to your practice account' : isRecruiter ? 'Sign in to your recruiter account' : 'Sign in to your tenant admin account'}
          </p>

          <form onSubmit={handleSubmit} noValidate className="login-form">
            {/* Email */}
            <div className="lf-field">
              <label className="lf-label" htmlFor="login-email">
                {isPractice ? 'Email' : 'Company Email'}
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                className="lf-input"
                placeholder={isPractice ? 'you@example.com' : 'you@company.com'}
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="username"
              />
            </div>

            {/* Password */}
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
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="lf-eye"
                  onClick={() => setShowPassword(v => !v)}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="lf-submit"
              disabled={loading}
              id="login-submit-button"
            >
              {loading
                ? <span className="lf-spinner" />
                : `Sign In as ${isPractice ? 'Practitioner' : isRecruiter ? 'Recruiter' : 'Tenant Admin'}`}
            </button>
          </form>

          {!isTenantAdmin && (
            <p className="login-switch">
              Don't have an account?{' '}
              <Link
                to={isPractice ? '/signup/practice' : '/login?role=recruiter'}
                className="login-switch-link"
              >
                {isPractice ? 'Sign up' : 'Contact your admin'}
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
