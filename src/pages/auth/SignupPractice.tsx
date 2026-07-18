import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ChevronRight, ChevronLeft } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { OtpModal } from '../../components/OtpModal';
import { BrandLogo } from '../../components/BrandLogo';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';

interface PasswordCredentialInit { id: string; password: string; name?: string; }
declare class PasswordCredential extends Credential { constructor(data: PasswordCredentialInit); }
import toast from 'react-hot-toast';

const PASSOUT_YEARS = Array.from({ length: 11 }, (_, i) => 2020 + i);

export const SignupPractice: React.FC = () => {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [step, setStep] = useState(1);
  const [showOtp, setShowOtp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    college: '',
    dob: '',
    passoutYear: 2025,
    currentCompany: '',
    linkedinProfile: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const update = (field: string, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validateStep1 = () => {
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) errs.name = 'Name is required';
    if (!formData.email.trim()) errs.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) errs.email = 'Invalid email';
    if (!formData.password) errs.password = 'Password is required';
    else if (formData.password.length < 8) errs.password = 'Password must be at least 8 characters';
    if (formData.password !== formData.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep2 = () => {
    const errs: Record<string, string> = {};
    if (!formData.college.trim()) errs.college = 'College is required';
    if (!formData.dob) errs.dob = 'Date of birth is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (validateStep1()) setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep2()) return;
    setLoading(true);
    try {
      await authService.signupPractice({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        college: formData.college,
        dob: formData.dob,
        passoutYear: formData.passoutYear,
        currentCompany: formData.currentCompany || undefined,
        linkedinProfile: formData.linkedinProfile || undefined,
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
    const data = await authService.verifyOtp({ email: formData.email, otp, role: 'PRACTICE' });
    // data is LoginResponse — build a User object for the store
    const user = {
      id: data.userId,
      name: data.name,
      email: data.email,
      college: formData.college,
      dob: formData.dob,
      passoutYear: formData.passoutYear,
      role: 'PRACTICE' as const,
      emailVerified: true,
    };
    setAuth(user, data.token);
    
    // Explicitly tell the browser to save the password using the Credential Management API
    if (typeof PasswordCredential !== 'undefined' && navigator.credentials?.store) {
      const cred = new PasswordCredential({ id: formData.email, password: formData.password });
      navigator.credentials.store(cred).catch(console.warn);
    }

    toast.success('Account created! Welcome to mutex 🎉');
    navigate('/practice');
  };

  const handleResendOtp = async () => {
    await authService.resendOtp(formData.email);
  };

  return (
    <div className="auth-page auth-page-full">
      <div className="auth-container auth-container-centered">
        <div className="auth-card auth-card-wide">
          <Link to="/" className="auth-logo">
            <div className="auth-logo-icon"><BrandLogo /></div>
            <span className="auth-logo-text">mutex</span>
          </Link>

          <div className="auth-steps">
            <div className={`auth-step ${step >= 1 ? 'auth-step-active' : ''}`}>
              <span className="auth-step-num">1</span>
              <span className="auth-step-label">Account</span>
            </div>
            <div className="auth-step-line" />
            <div className={`auth-step ${step >= 2 ? 'auth-step-active' : ''}`}>
              <span className="auth-step-num">2</span>
              <span className="auth-step-label">Profile</span>
            </div>
          </div>

          <h1 className="auth-title">Create your account</h1>
          <p className="auth-subtitle">Join thousands of engineers practicing on real projects</p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div style={{ display: step === 1 ? 'block' : 'none' }}>
                <Input
                  label="Full Name"
                  placeholder="John Doe"
                  value={formData.name}
                  onChange={(e) => update('name', e.target.value)}
                  error={errors.name}
                  id="signup-name"
                  autoComplete="name"
                />
                <Input
                  label="Email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={(e) => update('email', e.target.value)}
                  error={errors.email}
                  id="signup-email"
                  autoComplete="username"
                />
                <Input
                  label="Password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Min. 8 characters"
                  value={formData.password}
                  onChange={(e) => update('password', e.target.value)}
                  error={errors.password}
                  id="signup-password"
                  autoComplete="new-password"
                  rightIcon={
                    <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)}>
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  }
                />
                <Input
                  label="Confirm Password"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Repeat your password"
                  value={formData.confirmPassword}
                  onChange={(e) => update('confirmPassword', e.target.value)}
                  error={errors.confirmPassword}
                  id="signup-confirm-password"
                  autoComplete="new-password"
                  rightIcon={
                    <button type="button" className="password-toggle" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  }
                />
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  className="auth-submit"
                  onClick={handleNext}
                  rightIcon={<ChevronRight size={18} />}
                  id="signup-next-button"
                >
                  Continue
                </Button>
            </div>

            <div style={{ display: step === 2 ? 'block' : 'none' }}>
                <Input
                  label="College / University"
                  placeholder="e.g., IIT Delhi"
                  value={formData.college}
                  onChange={(e) => update('college', e.target.value)}
                  error={errors.college}
                  id="signup-college"
                />
                <Input
                  label="Date of Birth"
                  type="date"
                  value={formData.dob}
                  onChange={(e) => update('dob', e.target.value)}
                  error={errors.dob}
                  id="signup-dob"
                />
                <div className="input-wrapper">
                  <label className="input-label" htmlFor="signup-passout-year">Passout Year</label>
                  <select
                    id="signup-passout-year"
                    className="input-field"
                    value={formData.passoutYear}
                    onChange={(e) => update('passoutYear', Number(e.target.value))}
                  >
                    {PASSOUT_YEARS.map((year) => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
                <Input
                  label="Current Company (optional)"
                  placeholder="e.g., Google"
                  value={formData.currentCompany}
                  onChange={(e) => update('currentCompany', e.target.value)}
                  id="signup-current-company"
                />
                <Input
                  label="LinkedIn Profile (optional)"
                  type="url"
                  placeholder="https://linkedin.com/in/..."
                  value={formData.linkedinProfile}
                  onChange={(e) => update('linkedinProfile', e.target.value)}
                  id="signup-linkedin"
                />
                <div className="auth-step-buttons">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setStep(1)}
                    leftIcon={<ChevronLeft size={18} />}
                    id="signup-back-button"
                  >
                    Back
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    loading={loading}
                    className="auth-submit"
                    id="signup-submit-button"
                  >
                    Create Account
                  </Button>
                </div>
            </div>
          </form>

          <p className="auth-switch">
            Already have an account?{' '}
            <Link to="/login?role=practice" className="auth-switch-link">Sign in</Link>
          </p>
          <p className="auth-switch">
            Are you a recruiter?{' '}
            <Link to="/signup/recruiter" className="auth-switch-link">Sign up here</Link>
          </p>
        </div>
      </div>

      <OtpModal
        isOpen={showOtp}
        onClose={() => setShowOtp(false)}
        email={formData.email}
        onVerify={handleVerifyOtp}
        onResend={handleResendOtp}
      />
    </div>
  );
};
