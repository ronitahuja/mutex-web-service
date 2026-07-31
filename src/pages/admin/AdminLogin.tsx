import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { adminAuthService } from '../../services/adminAuthService';
import { useAdminStore } from '../../store/adminAuthStore';
import { BrandLogo } from '../../components/BrandLogo';
import toast from 'react-hot-toast';
import { getApiErrorMessage } from '../../utils/apiError';

export default function AdminLogin() {
  const navigate = useNavigate();
  const { setAdminAuth } = useAdminStore();

  const [email, setEmail]             = useState('');
  const [password, setPassword]       = useState('');
  const [showPass, setShowPass]       = useState(false);
  const [loading, setLoading]         = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { toast.error('Fill in all fields'); return; }
    setLoading(true);
    try {
      const data = await adminAuthService.login(email, password);
      setAdminAuth({ id: data.id, email: data.email, name: data.name }, data.token);
      toast.success(`Welcome, ${data.name}`);
      navigate('/admin', { replace: true });
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Invalid email or password'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="adl-page">
      {/* Left panel */}
      <div className="adl-left">
        <div className="adl-left-inner">
          <div className="adl-brand">
            <div className="adl-brand-icon"><BrandLogo /></div>
            <span className="adl-brand-text">Mutex</span>
          </div>
          <div className="adl-left-content">
            <div className="adl-shield"><ShieldCheck size={48} /></div>
            <h2 className="adl-left-title">Admin Console</h2>
            <p className="adl-left-sub">
              Manage platform administrators and tenant organizations. Restricted access only.
            </p>
            <div className="adl-access-note">
              <span className="adl-access-dot" />
              Only authorised Mutex team members can access this area
            </div>
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="adl-right">
        <div className="adl-form-wrap">
          <div className="adl-form-header">
            <div className="adl-form-icon"><ShieldCheck size={20} /></div>
            <h1 className="adl-form-title">Admin Sign In</h1>
            <p className="adl-form-sub">Sign in to manage the Mutex platform</p>
          </div>

          <form onSubmit={handleSubmit} className="adl-form" noValidate>
            <div className="adl-field">
              <label className="adl-label" htmlFor="adl-email">Email</label>
              <input
                id="adl-email"
                type="email"
                className="adl-input"
                placeholder="admin@company.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div className="adl-field">
              <label className="adl-label" htmlFor="adl-password">Password</label>
              <div className="adl-input-wrap">
                <input
                  id="adl-password"
                  type={showPass ? 'text' : 'password'}
                  className="adl-input adl-input--padded"
                  placeholder="Enter admin password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="adl-eye"
                  onClick={() => setShowPass(v => !v)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="adl-submit" disabled={loading} id="adl-submit-btn">
              {loading ? <span className="adl-spinner" /> : 'Sign In as Admin'}
            </button>
          </form>

          <p className="adl-footer">
            Not an admin?{' '}
            <a href="/login" className="adl-footer-link">Go to user login</a>
          </p>
        </div>
      </div>
    </div>
  );
}
