import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Code2, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { authService } from '../../services/authService';
import toast from 'react-hot-toast';

export const Login: React.FC = () => {
  const [searchParams] = useSearchParams();
  const role = searchParams.get('role') || 'practice';
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const isPractice = role !== 'recruiter';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { toast.error('Please fill in all fields'); return; }
    setLoading(true);
    try {
      const data = isPractice
        ? await authService.loginPractice(email, password)
        : await authService.loginRecruiter(email, password);
      const user = {
        id: data.userId,
        name: data.name,
        email: data.email,
        role: data.role as 'PRACTICE' | 'RECRUITER',
        emailVerified: data.emailVerified,
      } as any;
      setAuth(user, data.token);
      toast.success(`Welcome back, ${data.name}!`);
      navigate(isPractice ? '/practice' : '/recruiter');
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
            <div className="login-brand-icon"><Code2 size={22} /></div>
            <span className="login-brand-text">mutex</span>
          </Link>
          <div className="login-left-headline">
            <h2 className="login-left-title">
              {isPractice ? 'Level up your\ncoding skills' : 'Hire smarter\nwith mutex'}
            </h2>
            <p className="login-left-sub">
              {isPractice
                ? 'Debug real codebases, get AI guidance, and prove what you can do.'
                : 'Create real-world assessments and watch candidates in action.'}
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
          {/* Role switcher */}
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
              className={`login-role-btn${!isPractice ? ' login-role-btn--active' : ''}`}
              id="login-role-recruiter"
            >
              Recruiter
            </Link>
          </div>

          <h1 className="login-title">Welcome back</h1>
          <p className="login-subtitle">
            {isPractice ? 'Sign in to your practice account' : 'Sign in to your recruiter account'}
          </p>

          <form onSubmit={handleSubmit} noValidate className="login-form">
            {/* Email */}
            <div className="lf-field">
              <label className="lf-label" htmlFor="login-email">
                {isPractice ? 'Email' : 'Company Email'}
              </label>
              <input
                id="login-email"
                type="email"
                className="lf-input"
                placeholder={isPractice ? 'you@example.com' : 'you@company.com'}
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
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
                : `Sign In as ${isPractice ? 'Practitioner' : 'Recruiter'}`}
            </button>
          </form>

          <p className="login-switch">
            Don't have an account?{' '}
            <Link
              to={isPractice ? '/signup/practice' : '/signup/recruiter'}
              className="login-switch-link"
            >
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
