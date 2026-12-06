import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Cpu } from 'lucide-react';
import TechBackdrop from '../components/TechBackdrop';
import { api } from '../services/api';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [generatedCodeHint, setGeneratedCodeHint] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email: email.trim() });
      setMessage(res.data.message);
      if (res.data.demoResetCode) {
        setGeneratedCodeHint(res.data.demoResetCode);
      }
      setStep('reset');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not process reset request.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await api.post('/auth/reset-password', {
        email: email.trim(),
        resetCode: resetCode.trim(),
        newPassword,
      });
      setMessage(res.data.message);
      setTimeout(() => navigate('/login'), 1500);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#030B2B] text-white flex flex-col items-center justify-center p-6">
      <TechBackdrop />

      <div className="relative z-10 w-full max-w-md flex flex-col items-center">
        <div className="mb-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0066FF]/35 to-[#7028FF]/45 border border-[#00D4FF]/45 shadow-[0_0_20px_rgba(0,212,255,0.28)] flex items-center justify-center text-[#00D4FF]">
            <Cpu className="w-5 h-5" />
          </div>
          <span className="font-display text-2xl font-extrabold bg-gradient-to-r from-[#00D4FF] via-[#A5C7FF] to-[#7028FF] bg-clip-text text-transparent">
            SkillNova AI
          </span>
        </div>

        <div className="w-full sn-card p-7">
          <h1 className="font-display text-xl font-bold text-white">Reset your password</h1>
          <p className="text-sm text-[#A5C7FF] mt-1">
            {step === 'request'
              ? 'Enter your registered email address to receive a verification code.'
              : 'Enter the 6-digit verification code and choose a new password.'}
          </p>

          {error && <div className="mt-4 p-3 sn-alert-error">{error}</div>}
          {message && (
            <div className="mt-4 p-3 sn-alert-success flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p>{message}</p>
                {generatedCodeHint && (
                  <p className="mt-1 font-mono text-xs font-semibold text-[#00D4FF]">
                    Verification code: {generatedCodeHint}
                  </p>
                )}
              </div>
            </div>
          )}

          {step === 'request' ? (
            <form onSubmit={handleRequestCode} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@university.edu"
                  className="sn-input px-3.5 py-2.5 text-sm"
                />
              </div>
              <button type="submit" disabled={loading} className="w-full py-2.5 px-4 sn-btn-primary text-sm">
                {loading ? 'Generating Code...' : 'Send Reset Code'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">
                  Verification Code
                </label>
                <input
                  type="text"
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="6-digit code"
                  className="sn-input px-3.5 py-2.5 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">
                  New Password (8+ chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="sn-input px-3.5 py-2.5 text-sm"
                />
              </div>
              <button type="submit" disabled={loading} className="w-full py-2.5 px-4 sn-btn-primary text-sm">
                {loading ? 'Updating Password...' : 'Reset Password'}
              </button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-[#00D4FF]/15">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A5C7FF] hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Login</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
