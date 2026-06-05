import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Code2, Eye, EyeOff } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { OtpModal } from '../../components/OtpModal';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

export const SignupRecruiter: React.FC = () => {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [showOtp, setShowOtp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    companyEmail: '',
    password: '',
    confirmPassword: '',
    companyName: '',
    companyWebsite: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const update = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) errs.name = 'Name is required';
    if (!formData.companyEmail.trim()) errs.companyEmail = 'Company email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.companyEmail)) errs.companyEmail = 'Invalid email';
    if (!formData.password) errs.password = 'Password is required';
    else if (formData.password.length < 8) errs.password = 'Password must be at least 8 characters';
    if (formData.password !== formData.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    if (!formData.companyName.trim()) errs.companyName = 'Company name is required';
    if (!formData.companyWebsite.trim()) errs.companyWebsite = 'Company website is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await authService.signupRecruiter({
        name: formData.name,
        companyEmail: formData.companyEmail,
        password: formData.password,
        companyName: formData.companyName,
        companyWebsite: formData.companyWebsite,
      });
      setShowOtp(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Signup failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (otp: string) => {
    const data = await authService.verifyOtp({ email: formData.companyEmail, otp, role: 'RECRUITER' });
    // data is LoginResponse — build a User object for the store
    const user = {
      id: data.userId,
      name: data.name,
      companyEmail: data.email,
      companyName: formData.companyName,
      companyWebsite: formData.companyWebsite,
      role: 'RECRUITER' as const,
      emailVerified: true,
    };
    setAuth(user, data.token);
    toast.success('Account created! Welcome to mutex 🎉');
    navigate('/recruiter');
  };

  const handleResendOtp = async () => {
    await authService.resendOtp(formData.companyEmail, 'RECRUITER');
  };

  return (
    <div className="auth-page auth-page-full">
      <div className="auth-container auth-container-centered">
        <div className="auth-card auth-card-wide">
          <Link to="/" className="auth-logo">
            <div className="auth-logo-icon"><Code2 size={20} /></div>
            <span className="auth-logo-text">mutex</span>
          </Link>

          <h1 className="auth-title">Create recruiter account</h1>
          <p className="auth-subtitle">Start building real-world coding assessments</p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <Input
              label="Full Name"
              placeholder="Jane Smith"
              value={formData.name}
              onChange={(e) => update('name', e.target.value)}
              error={errors.name}
              id="recruiter-signup-name"
              autoComplete="name"
            />
            <Input
              label="Company Email"
              type="email"
              placeholder="you@company.com"
              value={formData.companyEmail}
              onChange={(e) => update('companyEmail', e.target.value)}
              error={errors.companyEmail}
              id="recruiter-signup-email"
              autoComplete="email"
            />
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Min. 8 characters"
              value={formData.password}
              onChange={(e) => update('password', e.target.value)}
              error={errors.password}
              id="recruiter-signup-password"
              rightIcon={
                <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              }
            />
            <Input
              label="Confirm Password"
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Repeat your password"
              value={formData.confirmPassword}
              onChange={(e) => update('confirmPassword', e.target.value)}
              error={errors.confirmPassword}
              id="recruiter-signup-confirm-password"
              rightIcon={
                <button type="button" className="password-toggle" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              }
            />
            <Input
              label="Company Name"
              placeholder="e.g., Acme Corp"
              value={formData.companyName}
              onChange={(e) => update('companyName', e.target.value)}
              error={errors.companyName}
              id="recruiter-signup-company"
            />
            <Input
              label="Company Website"
              type="url"
              placeholder="https://yourcompany.com"
              value={formData.companyWebsite}
              onChange={(e) => update('companyWebsite', e.target.value)}
              error={errors.companyWebsite}
              id="recruiter-signup-website"
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              className="auth-submit"
              id="recruiter-signup-submit"
            >
              Create Recruiter Account
            </Button>
          </form>

          <p className="auth-switch">
            Already have an account?{' '}
            <Link to="/login?role=recruiter" className="auth-switch-link">Sign in</Link>
          </p>
          <p className="auth-switch">
            Looking to practice?{' '}
            <Link to="/signup/practice" className="auth-switch-link">Sign up here</Link>
          </p>
        </div>
      </div>

      <OtpModal
        isOpen={showOtp}
        onClose={() => setShowOtp(false)}
        email={formData.companyEmail}
        onVerify={handleVerifyOtp}
        onResend={handleResendOtp}
      />
    </div>
  );
};
