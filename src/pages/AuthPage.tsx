import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  Cpu,
  Eye,
  EyeOff,
  GraduationCap,
  Layers,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

type AuthTab = 'login' | 'register';

interface AuthPageProps {
  initialTab: AuthTab;
}

const BACKDROP_IMAGE = '/src/assets/images/ai_neural_backdrop_1796399535817.jpg';

export default function AuthPage({ initialTab }: AuthPageProps) {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<AuthTab>(initialTab);
  const [imageLoaded, setImageLoaded] = useState(true);

  // Sign In state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  // Create Account state
  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    collegeName: '',
    degree: 'B.Tech',
    branch: 'CSE (Data Science)',
    currentAcademicYear: '3rd Year',
    graduationYear: String(new Date().getFullYear() + 1),
  });
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regError, setRegError] = useState('');
  const [regSubmitting, setRegSubmitting] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const switchTab = (tab: AuthTab) => {
    setActiveTab(tab);
    setLoginError('');
    setRegError('');
    navigate(tab === 'login' ? '/login' : '/register', { replace: true });
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginEmail.trim() || !loginPassword) {
      setLoginError('Please enter both your email address and password.');
      return;
    }

    setLoginSubmitting(true);
    try {
      await login(loginEmail.trim(), loginPassword, rememberMe);
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      setLoginError(err?.response?.data?.error || 'Login failed. Please check your credentials.');
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleRegChange = (field: string, value: string) => {
    setRegForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (
      !regForm.fullName.trim() ||
      !regForm.email.trim() ||
      !regForm.password ||
      !regForm.confirmPassword ||
      !regForm.collegeName.trim() ||
      !regForm.degree.trim() ||
      !regForm.branch.trim()
    ) {
      setRegError('Please fill in all required registration fields.');
      return;
    }
    if (regForm.password.length < 8) {
      setRegError('Password must be at least 8 characters long.');
      return;
    }
    if (regForm.password !== regForm.confirmPassword) {
      setRegError('Passwords do not match.');
      return;
    }

    setRegSubmitting(true);
    try {
      await register(regForm);
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      setRegError(err?.response?.data?.error || 'Registration failed. Please review your details.');
    } finally {
      setRegSubmitting(false);
    }
  };

  const inputClass =
    'w-full bg-slate-900/75 border border-slate-700/80 text-slate-100 placeholder-slate-400 text-sm rounded-xl py-2.5 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-cyan-400/70 focus:border-cyan-400/70 transition-colors';

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#020817] text-slate-100 flex flex-col items-center justify-center px-4 py-8 sm:px-6">
      {/* Futuristic Technology Background Layer */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        {imageLoaded && (
          <img
            src={BACKDROP_IMAGE}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImageLoaded(false)}
            className="w-full h-full object-cover opacity-55 scale-105"
          />
        )}

        {/* Deep Midnight Navy & Electric Blue/Violet Scrim */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#020617]/90 via-[#07112e]/78 to-[#0d0b2b]/90" />

        {/* Subtle Circuit Grid Pattern */}
        <svg
          className="absolute inset-0 w-full h-full opacity-25"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="circuit-grid" width="80" height="80" patternUnits="userSpaceOnUse">
              <path
                d="M 80 0 L 0 0 0 80"
                fill="none"
                stroke="rgba(56, 189, 248, 0.16)"
                strokeWidth="0.8"
              />
              <circle cx="0" cy="0" r="2" fill="rgba(139, 92, 246, 0.4)" />
              <circle cx="80" cy="80" r="1.5" fill="rgba(34, 211, 238, 0.35)" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#circuit-grid)" />
        </svg>

        {/* Ambient Soft Glows */}
        <motion.div
          animate={{ opacity: [0.3, 0.55, 0.3], scale: [1, 1.06, 1] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-28 -left-24 w-[28rem] h-[28rem] rounded-full bg-blue-600/25 blur-3xl"
        />
        <motion.div
          animate={{ opacity: [0.25, 0.5, 0.25], scale: [1, 1.08, 1] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
          className="absolute -bottom-32 -right-24 w-[32rem] h-[32rem] rounded-full bg-violet-600/25 blur-3xl"
        />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[38rem] h-[24rem] rounded-full bg-cyan-500/10 blur-3xl" />
      </div>

      {/* Centered Content Stack */}
      <div className="relative z-10 w-full max-w-xl flex flex-col items-center">
        {/* Centered SkillNova AI Heading */}
        <div className="mb-6 flex items-center justify-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500/25 via-blue-600/30 to-violet-600/35 border border-cyan-400/40 shadow-[0_0_24px_rgba(56,189,248,0.28)] flex items-center justify-center shrink-0">
            <Cpu className="w-6 h-6 text-cyan-300" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400 bg-clip-text text-transparent">
            SkillNova AI
          </h1>
        </div>

        {/* Dark Glassmorphism Authentication Card */}
        <div
          className={`w-full transition-all duration-300 rounded-2xl bg-slate-950/75 backdrop-blur-xl border border-blue-400/25 ring-1 ring-violet-500/20 shadow-[0_24px_80px_rgba(2,6,23,0.9),0_0_40px_rgba(59,130,246,0.16)] p-5 sm:p-7 ${
            activeTab === 'login' ? 'max-w-md' : 'max-w-xl'
          }`}
        >
          {/* Two Side-by-Side Equal-Width Tabs */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 gap-2 p-1.5 rounded-xl bg-slate-900/80 border border-slate-800/90 mb-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'login'}
              onClick={() => switchTab('login')}
              className={`w-full py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                activeTab === 'login'
                  ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-[0_0_20px_rgba(79,70,229,0.5)]'
                  : 'bg-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              Sign In to Your Account
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'register'}
              onClick={() => switchTab('register')}
              className={`w-full py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                activeTab === 'register'
                  ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-[0_0_20px_rgba(79,70,229,0.5)]'
                  : 'bg-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Smooth Tab Panel Transition */}
          <AnimatePresence mode="wait">
            {activeTab === 'login' ? (
              <motion.div
                key="login-panel"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                {loginError && (
                  <div
                    role="alert"
                    className="mb-4 p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-sm text-rose-200"
                  >
                    {loginError}
                  </div>
                )}

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="auth-login-email"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-cyan-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-login-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="student@university.edu"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-login-password"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-cyan-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-login-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        className={`${inputClass} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
                        aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                      >
                        {showLoginPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-600 bg-slate-900 text-blue-500 focus:ring-cyan-400"
                      />
                      <span>Remember Me</span>
                    </label>

                    <Link
                      to="/forgot-password"
                      className="text-xs sm:text-sm font-medium text-cyan-300 hover:text-cyan-200 transition-colors"
                    >
                      Forgot Password?
                    </Link>
                  </div>

                  <button
                    type="submit"
                    disabled={loginSubmitting}
                    className="w-full mt-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:via-indigo-500 hover:to-violet-500 disabled:opacity-60 text-white text-sm font-semibold shadow-[0_0_24px_rgba(59,130,246,0.35)] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{loginSubmitting ? 'Signing In...' : 'Login'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </motion.div>
            ) : (
              <motion.div
                key="register-panel"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                {regError && (
                  <div
                    role="alert"
                    className="mb-4 p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-sm text-rose-200"
                  >
                    {regError}
                  </div>
                )}

                <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="reg-fullname"
                        className="block text-xs font-medium text-slate-300 mb-1"
                      >
                        Full Name *
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-cyan-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="reg-fullname"
                          type="text"
                          required
                          value={regForm.fullName}
                          onChange={(e) => handleRegChange('fullName', e.target.value)}
                          placeholder="Aarav Sharma"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-email"
                        className="block text-xs font-medium text-slate-300 mb-1"
                      >
                        Email Address *
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-cyan-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="reg-email"
                          type="email"
                          required
                          value={regForm.email}
                          onChange={(e) => handleRegChange('email', e.target.value)}
                          placeholder="aarav@college.edu"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="reg-password"
                        className="block text-xs font-medium text-slate-300 mb-1"
                      >
                        Password (8+ chars) *
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-cyan-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="reg-password"
                          type={showRegPassword ? 'text' : 'password'}
                          required
                          minLength={8}
                          value={regForm.password}
                          onChange={(e) => handleRegChange('password', e.target.value)}
                          placeholder="Create password"
                          className={`${inputClass} pr-10`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((prev) => !prev)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
                          aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                        >
                          {showRegPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-confirm-password"
                        className="block text-xs font-medium text-slate-300 mb-1"
                      >
                        Confirm Password *
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-cyan-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="reg-confirm-password"
                          type={showRegPassword ? 'text' : 'password'}
                          required
                          minLength={8}
                          value={regForm.confirmPassword}
                          onChange={(e) => handleRegChange('confirmPassword', e.target.value)}
                          placeholder="Repeat password"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-college"
                      className="block text-xs font-medium text-slate-300 mb-1"
                    >
                      College Name *
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-cyan-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="reg-college"
                        type="text"
                        required
                        value={regForm.collegeName}
                        onChange={(e) => handleRegChange('collegeName', e.target.value)}
                        placeholder="Institute of Engineering & Technology"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="reg-degree"
                        className="block text-xs font-medium text-slate-300 mb-1"
                      >
                        Degree *
                      </label>
                      <div className="relative">
                        <GraduationCap className="w-4 h-4 text-cyan-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="reg-degree"
                          type="text"
                          required
                          value={regForm.degree}
                          onChange={(e) => handleRegChange('degree', e.target.value)}
                          placeholder="B.Tech / B.E. / BCA / MCA"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-branch"
                        className="block text-xs font-medium text-slate-300 mb-1"
                      >
                        Branch *
                      </label>
                      <div className="relative">
                        <BookOpen className="w-4 h-4 text-cyan-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="reg-branch"
                          type="text"
                          required
                          value={regForm.branch}
                          onChange={(e) => handleRegChange('branch', e.target.value)}
                          placeholder="CSE (Data Science)"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="reg-year"
                        className="block text-xs font-medium text-slate-300 mb-1"
                      >
                        Current Academic Year *
                      </label>
                      <div className="relative">
                        <Layers className="w-4 h-4 text-cyan-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <select
                          id="reg-year"
                          value={regForm.currentAcademicYear}
                          onChange={(e) =>
                            handleRegChange('currentAcademicYear', e.target.value)
                          }
                          className={`${inputClass} appearance-none`}
                        >
                          <option value="1st Year" className="bg-slate-900 text-slate-100">
                            1st Year
                          </option>
                          <option value="2nd Year" className="bg-slate-900 text-slate-100">
                            2nd Year
                          </option>
                          <option value="3rd Year" className="bg-slate-900 text-slate-100">
                            3rd Year
                          </option>
                          <option value="4th Year" className="bg-slate-900 text-slate-100">
                            4th Year
                          </option>
                          <option value="Fresh Graduate" className="bg-slate-900 text-slate-100">
                            Fresh Graduate
                          </option>
                          <option value="Postgraduate" className="bg-slate-900 text-slate-100">
                            Postgraduate
                          </option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-grad-year"
                        className="block text-xs font-medium text-slate-300 mb-1"
                      >
                        Graduation Year *
                      </label>
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-cyan-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="reg-grad-year"
                          type="number"
                          required
                          min={2020}
                          max={2035}
                          value={regForm.graduationYear}
                          onChange={(e) => handleRegChange('graduationYear', e.target.value)}
                          className={`${inputClass} tabular-nums`}
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={regSubmitting}
                    className="w-full mt-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:via-indigo-500 hover:to-violet-500 disabled:opacity-60 text-white text-sm font-semibold shadow-[0_0_24px_rgba(59,130,246,0.35)] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{regSubmitting ? 'Creating Account...' : 'Create Account'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
