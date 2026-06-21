import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { tenantAdminService } from '../../services/tenantAdminService';
import { Building2, Lock, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

export default function TenantAdminOnboarding() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  if (!token) {
    return (
      <div className="ps-container">
        <div className="ps-card">
          <div className="ps-header">
            <h1 className="ps-title">Invalid Link</h1>
            <p className="ps-subtitle">No onboarding token found. Please check your email link.</p>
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
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await tenantAdminService.onboard({ token, password });
      toast.success('Password set successfully!');
      navigate('/login');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to complete onboarding');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ps-container">
      <div className="ps-card">
        <div className="ps-header">
          <div className="ps-logo">
            <div className="ps-logo-icon">
              <Building2 size={24} />
            </div>
            <span className="ps-logo-text">mutex</span>
          </div>
          <h1 className="ps-title">Welcome to Mutex</h1>
          <p className="ps-subtitle">Set your password to activate your Tenant Admin account.</p>
        </div>

        <form onSubmit={handleSubmit} className="ps-form">
          <div className="ps-input-group">
            <label className="ps-label">New Password</label>
            <div className="ps-input-wrap">
              <Lock size={16} className="ps-input-icon" />
              <input
                type="password"
                className="ps-input"
                placeholder="Must be at least 8 characters"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>
          </div>

          <div className="ps-input-group">
            <label className="ps-label">Confirm Password</label>
            <div className="ps-input-wrap">
              <Lock size={16} className="ps-input-icon" />
              <input
                type="password"
                className="ps-input"
                placeholder="Confirm your new password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="ps-btn" disabled={loading}>
            <span>{loading ? 'Activating...' : 'Set Password & Continue'}</span>
            <ArrowRight size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
