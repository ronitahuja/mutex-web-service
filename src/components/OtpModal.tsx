import React, { useRef, useEffect, useState } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import toast from 'react-hot-toast';

interface OtpModalProps {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<void>;
}

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60;

export const OtpModal: React.FC<OtpModalProps> = ({ isOpen, onClose, email, onVerify, onResend }) => {
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setOtp(Array(OTP_LENGTH).fill(''));
    setCountdown(RESEND_COOLDOWN);
    setTimeout(() => inputRefs.current[0]?.focus(), 100);
  }, [isOpen]);

  useEffect(() => {
    if (countdown === 0) return;
    const timer = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    const newOtp = [...otp];
    pasted.split('').forEach((char, i) => { newOtp[i] = char; });
    setOtp(newOtp);
    inputRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length !== OTP_LENGTH) {
      toast.error('Please enter the complete OTP');
      return;
    }
    setLoading(true);
    try {
      await onVerify(code);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid OTP. Please try again.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0) return;
    try {
      await onResend();
      setCountdown(RESEND_COOLDOWN);
      setOtp(Array(OTP_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
      toast.success('OTP resent to your email');
    } catch {
      toast.error('Failed to resend OTP');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Verify your email" size="sm">
      <div className="otp-modal">
        <p className="otp-desc">
          We sent a 6-digit code to <strong>{email}</strong>
        </p>

        <div className="otp-inputs" onPaste={handlePaste}>
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={(el) => { inputRefs.current[index] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              className={`otp-input ${digit ? 'otp-input-filled' : ''}`}
              id={`otp-input-${index}`}
              aria-label={`OTP digit ${index + 1}`}
            />
          ))}
        </div>

        <Button
          variant="primary"
          size="lg"
          onClick={handleVerify}
          loading={loading}
          className="otp-verify-btn"
          id="otp-verify-button"
        >
          Verify Email
        </Button>

        <div className="otp-resend">
          <span>Didn't receive the code?</span>
          <button
            className={`otp-resend-btn ${countdown > 0 ? 'otp-resend-disabled' : ''}`}
            onClick={handleResend}
            disabled={countdown > 0}
          >
            {countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
          </button>
        </div>
      </div>
    </Modal>
  );
};
