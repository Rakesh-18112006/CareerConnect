import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ShieldCheck,
  Mail,
  Lock,
  KeyRound,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Smartphone,
  ArrowLeft,
} from 'lucide-react';

type AuthMode = 'password' | 'otp-only' | 'forgot';
type FlowStep = 'input' | 'verify_otp';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const {
    login,
    verifyLoginOTP,
    requestOtpOnly,
    verifyOtpOnly,
    forgotPassword,
    resetPassword,
    resendOTP,
    student,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('password');
  const [step, setStep] = useState<FlowStep>('input');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (student) {
      navigate('/dashboard', { replace: true });
    }
  }, [student, navigate]);

  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  const switchMode = (newMode: AuthMode) => {
    setMode(newMode);
    setStep('input');
    setOtp('');
    setNewPassword('');
    setError(null);
    setSuccessMsg(null);
  };

  const getDomainTypoHint = (rawEmail: string): string | null => {
    const domain = rawEmail.trim().toLowerCase().split('@')[1];
    if (!domain) return null;
    if (domain === 'rgukktn.ac.in' || domain === 'rgukt.ac.in') {
      return 'Did you mean @rguktn.ac.in? (Check spelling: one "k")';
    }
    if (domain === 'rguktrkv.in' || domain === 'rguktrkvv.ac.in') {
      return 'Did you mean @rguktrkv.ac.in?';
    }
    return null;
  };
  const domainTypoHint = getDomainTypoHint(email);

  // Mode A: Password + OTP
  const handlePasswordLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res = await login(email, password);
      if (res.success && res.requiresLoginOTP) {
        setStep('verify_otp');
        setSuccessMsg(res.message);
        setCooldown(60);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Mode B: OTP-Only Request
  const handleOtpOnlyRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res = await requestOtpOnly(email);
      if (res.success) {
        setStep('verify_otp');
        setSuccessMsg(res.message);
        setCooldown(res.cooldownSeconds || 60);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to send login OTP.');
    } finally {
      setLoading(false);
    }
  };

  // Mode C: Forgot Password Request
  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res = await forgotPassword(email);
      if (res.success) {
        setStep('verify_otp');
        setSuccessMsg(res.message);
        setCooldown(res.cooldownSeconds || 60);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to send password reset OTP.');
    } finally {
      setLoading(false);
    }
  };

  // OTP Verification for Password+OTP or OTP-Only
  const handleVerifyLoginOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res =
        mode === 'password'
          ? await verifyLoginOTP(email, otp)
          : await verifyOtpOnly(email, otp);
      if (res.success) {
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid or expired OTP code.');
    } finally {
      setLoading(false);
    }
  };

  // Forgot Password Reset Submit
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res = await resetPassword(email, otp, newPassword);
      if (res.success) {
        setMode('password');
        setStep('input');
        setPassword('');
        setOtp('');
        setNewPassword('');
        setSuccessMsg(res.message);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Password reset failed. Check OTP and password rules.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setError(null);
    try {
      const otpType =
        mode === 'password'
          ? 'login_otp'
          : mode === 'otp-only'
          ? 'otp_only_login'
          : 'password_reset';
      const res = await resendOTP(email, otpType);
      setSuccessMsg(res.message);
      setCooldown(res.cooldownSeconds || 60);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to resend OTP.');
    }
  };

  const fillDemoCredentials = () => {
    setEmail('student@rguktn.ac.in');
    setPassword('Password@123');
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-b from-blue-600/20 via-indigo-600/10 to-transparent blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="flex justify-center">
          <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center font-black text-white text-2xl shadow-xl shadow-blue-500/30">
            RC
          </div>
        </div>
        <h2 className="mt-4 text-center text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          RGUKT Career Connect
        </h2>
        <p className="mt-1 text-center text-xs sm:text-sm text-slate-400">
          Exclusive Portal for RGUKT Nuzvid • RK Valley • Srikakulam • Ongole
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4 sm:px-0">
        <div className="bg-slate-800/90 backdrop-blur-xl py-7 px-6 sm:px-9 shadow-2xl rounded-2xl border border-slate-700/60">
          {/* Dual Login Mode Selector (visible on password / otp-only modes) */}
          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-900/80 rounded-xl border border-slate-700/70 mb-5">
              <button
                type="button"
                onClick={() => switchMode('password')}
                className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 transition ${
                  mode === 'password'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Login with Password</span>
              </button>
              <button
                type="button"
                onClick={() => switchMode('otp-only')}
                className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 transition ${
                  mode === 'otp-only'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Login with OTP Only</span>
              </button>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start space-x-2.5 text-red-400 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-start space-x-2.5 text-emerald-400 text-xs">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* ── MODE A: PASSWORD + OTP ───────────────────────────────────────── */}
          {mode === 'password' && step === 'input' && (
            <form onSubmit={handlePasswordLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Registered Student Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. n200145@rguktn.ac.in"
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-900/80 border border-slate-700 rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  />
                </div>
                {domainTypoHint && (
                  <p className="text-[11px] text-amber-400 mt-1 font-medium">{domainTypoHint}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Portal Account Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-[11px] font-semibold text-blue-400 hover:text-blue-300"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your portal account password"
                    className="w-full pl-9 pr-10 py-2.5 bg-slate-900/80 border border-slate-700 rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Verifying Password & Sending OTP...</span>
                  </>
                ) : (
                  <>
                    <span>Verify Password & Send OTP</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="pt-2 border-t border-slate-700/50">
                <button
                  type="button"
                  onClick={fillDemoCredentials}
                  className="w-full py-2 px-3 bg-slate-700/50 hover:bg-slate-700 text-slate-300 text-[11px] rounded-lg transition-colors flex items-center justify-center space-x-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                  <span>Auto-fill Demo Account (Suresh - RGUKT Nuzvid)</span>
                </button>
              </div>
            </form>
          )}

          {/* ── MODE B: OTP-ONLY REQUEST ─────────────────────────────────────── */}
          {mode === 'otp-only' && step === 'input' && (
            <form onSubmit={handleOtpOnlyRequest} className="space-y-4">
              <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-[11px] text-blue-300">
                Sign in securely without your password. We will send a single-use 6-digit OTP to your registered RGUKT Career Connect email.
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Registered Student Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. n200145@rguktn.ac.in"
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-900/80 border border-slate-700 rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  />
                </div>
                {domainTypoHint && (
                  <p className="text-[11px] text-amber-400 mt-1 font-medium">{domainTypoHint}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Sending Login OTP...</span>
                  </>
                ) : (
                  <>
                    <span>Send Login OTP to Email</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="text-right">
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="text-[11px] font-semibold text-blue-400 hover:text-blue-300"
                >
                  Forgot Password? Reset via OTP
                </button>
              </div>
            </form>
          )}

          {/* ── OTP VERIFICATION (SHARED FOR PASSWORD+OTP & OTP-ONLY) ────────── */}
          {mode !== 'forgot' && step === 'verify_otp' && (
            <form onSubmit={handleVerifyLoginOtpSubmit} className="space-y-4">
              <div className="text-center pb-1">
                <div className="w-12 h-12 rounded-full bg-blue-600/20 text-blue-400 mx-auto flex items-center justify-center mb-2">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-white">
                  {mode === 'password' ? 'Verify 2FA Login OTP' : 'Verify One-Time Login Code'}
                </h3>
                <p className="text-[11px] text-slate-400 mt-1">
                  Enter the 6-digit code sent to <strong className="text-slate-200">{email}</strong>. Expires in 5 minutes.
                </p>
              </div>

              <input
                type="text"
                maxLength={6}
                required
                autoFocus
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-full tracking-[8px] text-center font-mono font-bold text-2xl py-3 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              />

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Verifying Code...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Verify & Sign In to Dashboard</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-xs pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setStep('input');
                    setOtp('');
                    setError(null);
                  }}
                  className="text-slate-400 hover:text-white inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>

                <button
                  type="button"
                  disabled={cooldown > 0}
                  onClick={handleResend}
                  className="text-blue-400 hover:text-blue-300 disabled:opacity-50"
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          {/* ── MODE C: FORGOT PASSWORD FLOW ─────────────────────────────────── */}
          {mode === 'forgot' && step === 'input' && (
            <form onSubmit={handleForgotRequest} className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white">Reset Portal Password</h3>
                <p className="text-[11px] text-slate-400">
                  Enter your registered email address to receive a 6-digit password reset OTP.
                </p>
              </div>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your registered email"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-900/80 border border-slate-700 rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Sending Reset OTP...</span>
                  </>
                ) : (
                  <>
                    <span>Send Password Reset OTP</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => switchMode('password')}
                className="w-full text-center text-xs text-slate-400 hover:text-white pt-1"
              >
                &larr; Back to Login
              </button>
            </form>
          )}

          {mode === 'forgot' && step === 'verify_otp' && (
            <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white">Verify OTP & Set New Password</h3>
                <p className="text-[11px] text-slate-400">
                  Enter the 6-digit reset OTP sent to <strong className="text-slate-200">{email}</strong> and choose a new password.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">6-Digit Reset OTP</label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-full tracking-[6px] text-center font-mono font-bold text-xl py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  New Password (min 8 chars, letters & numbers)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new strong password"
                    className="w-full pl-9 pr-10 py-2.5 bg-slate-900/80 border border-slate-700 rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300"
                    tabIndex={-1}
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6 || newPassword.length < 8}
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Update Password</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => switchMode('password')}
                  className="text-slate-400 hover:text-white"
                >
                  &larr; Back to Login
                </button>
                <button
                  type="button"
                  disabled={cooldown > 0}
                  onClick={handleResend}
                  className="text-blue-400 hover:text-blue-300 disabled:opacity-50"
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          <div className="mt-6 text-center text-xs text-slate-400 pt-4 border-t border-slate-700/60">
            New RGUKT student?{' '}
            <Link to="/register" className="font-semibold text-blue-400 hover:text-blue-300">
              Create an account &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
