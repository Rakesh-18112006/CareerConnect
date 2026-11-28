import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  CAMPUS_CONFIGS,
  RGUKTCampus,
  EngineeringBranch,
  AcademicLevel,
  AcademicYear,
  AcademicSemester,
} from '@/types/shared';
import {
  GraduationCap,
  Mail,
  Lock,
  User,
  Building,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Calendar,
  Eye,
  EyeOff,
} from 'lucide-react';

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const { register, verifyEmail, resendOTP } = useAuth();

  const [step, setStep] = useState<'form' | 'verify_otp'>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);

  // Cooldown countdown for OTP resend
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [campus, setCampus] = useState<RGUKTCampus>('RGUKT Nuzvid');
  const [branch, setBranch] = useState<EngineeringBranch>('ECE');
  const [academicLevel, setAcademicLevel] = useState<AcademicLevel>('B.Tech');
  const [currentYear, setCurrentYear] = useState<AcademicYear>('B.Tech-3');
  const [currentSemester, setCurrentSemester] = useState<AcademicSemester>('Sem-1');
  const [studentId, setStudentId] = useState('');
  const [otp, setOtp] = useState('');
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  const APPROVED_RGUKT_DOMAINS = ['rguktn.ac.in', 'rguktrkv.ac.in', 'rguktsklm.ac.in', 'rguktong.ac.in'];

  const emailValidationError = useMemo(() => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) return null;
    const domain = trimmed.split('@')[1];
    if (!APPROVED_RGUKT_DOMAINS.includes(domain)) {
      return 'Please register using your official RGUKT student email address.';
    }
    return null;
  }, [email]);

  const idMatchError = useMemo(() => {
    const sid = studentId.trim().toUpperCase();
    const em = email.trim().toLowerCase();
    if (!sid || !em || !em.includes('@') || emailValidationError) return null;
    if (!/^[NRSO]\d{5,12}$/.test(sid)) {
      return 'Student ID must start with N/R/S/O followed by digits (e.g. N200145 or N2010012345).';
    }
    const idDigits = sid.replace(/\D/g, '').slice(0, 5);
    const emailDigits = em.split('@')[0].replace(/\D/g, '').slice(0, 5);
    if (idDigits.length < 5 || emailDigits.length < 5 || idDigits !== emailDigits) {
      return 'Your Student ID does not match your RGUKT email address. Please check both details.';
    }
    return null;
  }, [studentId, email, emailValidationError]);

  const currentProgressStep = redirecting ? 4 : creatingAccount ? 3 : step === 'verify_otp' ? 2 : 1;

  // Available branches dynamically determined by selected campus
  const availableBranches = useMemo(() => {
    const config = CAMPUS_CONFIGS[campus];
    return config ? config.allowedBranches : [];
  }, [campus]);

  // Adjust branch when campus changes if previous branch is not offered
  const handleCampusChange = (newCampus: RGUKTCampus) => {
    setCampus(newCampus);
    const config = CAMPUS_CONFIGS[newCampus];
    if (config && !config.allowedBranches.includes(branch)) {
      setBranch(config.allowedBranches[0]);
    }
  };

  // Adjust currentYear choices based on academic level
  const availableYears: AcademicYear[] = useMemo(() => {
    if (academicLevel === 'PUC') {
      return ['PUC-1', 'PUC-2'];
    }
    return ['B.Tech-1', 'B.Tech-2', 'B.Tech-3', 'B.Tech-4'];
  }, [academicLevel]);

  const handleLevelChange = (newLevel: AcademicLevel) => {
    setAcademicLevel(newLevel);
    if (newLevel === 'PUC') {
      setCurrentYear('PUC-1');
    } else {
      setCurrentYear('B.Tech-1');
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (emailValidationError) {
      setError(emailValidationError);
      return;
    }
    if (idMatchError) {
      setError(idMatchError);
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter your password.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the Terms and Privacy Policy to continue.');
      return;
    }

    setLoading(true);

    try {
      const res = await register({
        fullName,
        email: email.trim().toLowerCase(),
        password,
        campus,
        branch,
        academicLevel,
        currentYear,
        currentSemester,
        studentId: studentId.trim().toUpperCase(),
      });

      if (res.success) {
        setStep('verify_otp');
        setSuccessMsg(res.message);
        setCooldown(60);
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.errors?.[0]?.message ||
          'Registration failed. Please check the details entered.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTPSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    setCreatingAccount(true);

    try {
      const res = await verifyEmail(email.trim().toLowerCase(), otp);
      if (res.success) {
        setRedirecting(true);
        setSuccessMsg('Account registered and verified! Welcome to RGUKT Career Connect. Redirecting to your dashboard...');
        setTimeout(() => {
          navigate('/dashboard');
        }, 1200);
      }
    } catch (err: any) {
      setCreatingAccount(false);
      setError(err.response?.data?.message || 'Verification failed. Invalid or expired OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (cooldown > 0) return;
    setError(null);
    try {
      const res = await resendOTP(email, 'email_verification');
      setSuccessMsg(res.message);
      setCooldown(res.cooldownSeconds || 60);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to resend code');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-gradient-to-b from-blue-600/20 via-indigo-600/10 to-transparent blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-xl relative z-10">
        <div className="flex justify-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center font-black text-white text-xl shadow-xl shadow-blue-500/30">
            RC
          </div>
        </div>
        <h2 className="mt-3 text-center text-2xl font-extrabold text-white tracking-tight">
          RGUKT Student Registration
        </h2>
        <p className="mt-1 text-center text-xs text-slate-400">
          Sign up with your campus academic profile to discover opportunities & roadmaps
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-xl relative z-10">
        {/* 4-Step Registration Progress Flow */}
        <div className="mb-4 grid grid-cols-4 gap-2 text-[10px] font-bold">
          {[
            { num: 1, label: 'Enter Details' },
            { num: 2, label: 'Verify Email' },
            { num: 3, label: 'Create Account' },
            { num: 4, label: 'Dashboard' },
          ].map((s) => (
            <div
              key={s.num}
              className={`px-2 py-2 rounded-xl border text-center transition ${
                currentProgressStep >= s.num
                  ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                  : 'bg-slate-800/60 border-slate-700 text-slate-500'
              }`}
            >
              Step {s.num}: {s.label}
            </div>
          ))}
        </div>

        <div className="bg-slate-800/90 backdrop-blur-xl py-8 px-6 sm:px-10 shadow-2xl rounded-2xl border border-slate-700/60">
          {error && (
            <div className="mb-5 p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start space-x-2.5 text-red-400 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-5 p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-start space-x-2.5 text-emerald-400 text-xs">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {step === 'form' ? (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Full Name *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ramesh Kumar"
                      className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    />
                  </div>
                </div>

                {/* Student ID */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    RGUKT Student ID Number *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <GraduationCap className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value.toUpperCase())}
                      placeholder="e.g. N200145 or N2010012345"
                      className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition font-mono uppercase"
                    />
                  </div>
                  {idMatchError && <p className="text-[11px] text-red-400 mt-1">{idMatchError}</p>}
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Official RGUKT Email Address *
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
                    className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  />
                </div>
                {emailValidationError && <p className="text-[11px] text-red-400 mt-1">{emailValidationError}</p>}
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Create Portal Account Password * (min. 8 characters, letters & numbers)
                </label>
                <p className="text-[11px] text-slate-400 mb-1.5">
                  Choose a new password for your RGUKT Career Connect portal account. <span className="text-amber-400/90 font-medium">(Do NOT enter your personal Gmail/email password).</span>
                </p>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300 transition"
                    tabIndex={-1}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Confirm Password *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  />
                </div>
                {confirmPassword && confirmPassword !== password && (
                  <p className="text-[11px] text-red-400 mt-1">Passwords do not match.</p>
                )}
              </div>

              {/* Campus & Branch Selection (Strictly validated per verified curriculum) */}
              <div className="p-3.5 bg-slate-900/60 border border-slate-700/80 rounded-xl space-y-3">
                <div className="text-[11px] font-bold text-blue-400 uppercase tracking-wider flex items-center space-x-1.5">
                  <Building className="w-3.5 h-3.5" />
                  <span>Campus Academic Affiliation</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Campus Selection */}
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      RGUKT Campus *
                    </label>
                    <select
                      value={campus}
                      onChange={(e) => handleCampusChange(e.target.value as RGUKTCampus)}
                      className="w-full py-2 px-3 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    >
                      <option value="RGUKT Nuzvid">RGUKT Nuzvid (NUZ)</option>
                      <option value="RGUKT RK Valley">RGUKT RK Valley (RKV)</option>
                      <option value="RGUKT Srikakulam">RGUKT Srikakulam (SKLM)</option>
                      <option value="RGUKT Ongole">RGUKT Ongole (ONG)</option>
                    </select>
                  </div>

                  {/* Branch Selection (Dynamically populated from verified campus config) */}
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Academic Branch *
                    </label>
                    <select
                      value={branch}
                      onChange={(e) => setBranch(e.target.value as EngineeringBranch)}
                      className="w-full py-2 px-3 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 transition font-semibold text-blue-400"
                    >
                      {availableBranches.map((b) => (
                        <option key={b} value={b}>
                          {b} Engineering
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  {/* Academic Level */}
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Academic Level *
                    </label>
                    <select
                      value={academicLevel}
                      onChange={(e) => handleLevelChange(e.target.value as AcademicLevel)}
                      className="w-full py-2 px-3 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    >
                      <option value="B.Tech">B.Tech</option>
                      <option value="PUC">PUC (Pre-University)</option>
                    </select>
                  </div>

                  {/* Current Year */}
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Current Year *
                    </label>
                    <select
                      value={currentYear}
                      onChange={(e) => setCurrentYear(e.target.value as AcademicYear)}
                      className="w-full py-2 px-3 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    >
                      {availableYears.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Semester */}
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Current Semester *
                    </label>
                    <select
                      value={currentSemester}
                      onChange={(e) => setCurrentSemester(e.target.value as AcademicSemester)}
                      className="w-full py-2 px-3 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    >
                      <option value="Sem-1">Semester 1</option>
                      <option value="Sem-2">Semester 2</option>
                    </select>
                  </div>
                </div>
              </div>

              <label className="flex items-start space-x-2 text-[11px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 rounded border-slate-600"
                />
                <span>
                  I confirm that I am a genuine RGUKT student and agree to the Terms of Use and Privacy Policy.
                </span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Creating Student Account...</span>
                  </>
                ) : (
                  <>
                    <span>Submit & Verify Email via OTP</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOTPSubmit} className="space-y-4">
              <div className="text-center pb-2">
                <div className="w-12 h-12 rounded-full bg-blue-600/20 text-blue-400 mx-auto flex items-center justify-center mb-2">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-white">Verify Your RGUKT Email</h3>
                <p className="text-[11px] text-slate-400 mt-1">
                  We sent a 6-digit verification code to <strong className="text-slate-200">{email}</strong>
                </p>
                <p className="text-[10px] text-slate-500 italic mt-0.5">
                  (In dev mode, check the server terminal console for the simulated email log)
                </p>
              </div>

              <div>
                <input
                  type="text"
                  maxLength={6}
                  required
                  autoFocus
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-full tracking-[8px] text-center font-mono font-bold text-2xl py-3 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Activating Account...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verify Code & Complete Registration</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-xs pt-2">
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="text-slate-400 hover:text-white"
                >
                  &larr; Edit details
                </button>

                <button
                  type="button"
                  disabled={cooldown > 0}
                  onClick={handleResendOTP}
                  className="text-blue-400 hover:text-blue-300 disabled:opacity-50"
                >
                  {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend Code'}
                </button>
              </div>
            </form>
          )}

          <div className="mt-6 text-center text-xs text-slate-400 pt-4 border-t border-slate-700/60">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-blue-400 hover:text-blue-300">
              Sign in to your account &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

