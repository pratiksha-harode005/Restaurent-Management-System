import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { authApi } from '../../api/authApi';
import { ROLES } from '../../utils/constants';
import { 
  UtensilsCrossed, 
  Eye, 
  EyeOff, 
  Lock, 
  Mail, 
  ShieldCheck, 
  ChefHat, 
  ConciergeBell, 
  Users, 
  UserCheck,
  User,
  Phone,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  ChevronDown,
  KeyRound,
  CheckCircle2,
  X
} from 'lucide-react';

export const LoginPage = ({ initialSignUp = false }) => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Search query redirect
  const queryParams = new URLSearchParams(location.search);
  const redirectPath = queryParams.get('redirect');

  // Mode state: false = Login, true = Sign Up / Create Account
  const isRegisterRoute = location.pathname === '/register' || queryParams.get('tab') === 'signup';
  const [isSignUp, setIsSignUp] = useState(initialSignUp || isRegisterRoute);

  useEffect(() => {
    if (initialSignUp || isRegisterRoute) {
      setIsSignUp(true);
    }
  }, [initialSignUp, isRegisterRoute]);

  // Login form state
  const [email, setEmail] = useState('admin');
  const [password, setPassword] = useState('••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Sign Up form state (matching reference image)
  const [signUpData, setSignUpData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: ''
  });
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [showSignUpConfirmPassword, setShowSignUpConfirmPassword] = useState(false);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedQuickRole, setSelectedQuickRole] = useState(null);

  // Forgot Password OTP Flow State
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState(1); // 1: Email, 2: OTP, 3: New Password
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotDemoOtp, setForgotDemoOtp] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showForgotConfirmPassword, setShowForgotConfirmPassword] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotInfo, setForgotInfo] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  const readSavedPasswords = () => {
    try {
      const raw = localStorage.getItem('lunar_custom_passwords_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  };

  const saveCustomPassword = (targetEmail, newPass) => {
    const key = String(targetEmail || '').trim().toLowerCase();
    if (!key) return;
    try {
      const current = readSavedPasswords();
      current[key] = newPass;
      localStorage.setItem('lunar_custom_passwords_v1', JSON.stringify(current));
    } catch {
      // ignore storage errors
    }
  };

  // Manual Login Handler
  const handleManualLogin = (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!email || !password) {
      setError('Please provide both email/username and password.');
      return;
    }

    const lower = email.trim().toLowerCase();
    const savedPasswords = readSavedPasswords();
    if (savedPasswords[lower] && savedPasswords[lower] !== password) {
      setError('Incorrect password. Please try again or use Forgot Password.');
      return;
    }

    setLoading(true);
    let role = selectedQuickRole || ROLES.CUSTOMER;
    if (!selectedQuickRole) {
      const lower = email.toLowerCase();
      if (lower.includes('admin')) role = ROLES.ADMIN;
      else if (lower.includes('manager')) role = ROLES.MANAGER;
      else if (lower.includes('kitchen')) role = ROLES.KITCHEN;
      else if (lower.includes('reception')) role = ROLES.RECEPTIONIST;
      else if (lower.includes('waiter')) role = ROLES.WAITER;
    }

    const uniqueCustomerId = role === ROLES.CUSTOMER
      ? `cust-${lower.replace(/[^a-z0-9]/g, '_')}`
      : undefined;
    login(role, { ...(uniqueCustomerId ? { id: uniqueCustomerId } : {}), email, role, name: email.split('@')[0] });
    setTimeout(() => {
      setLoading(false);
      redirectToRole(role);
    }, 150);
  };

  // Quick Role Button Select (user clicks Login button to enter portal)
  const handleQuickRoleLogin = (role) => {
    if (loading) return;
    setError('');
    setSelectedQuickRole(role);
    const presetEmails = {
      [ROLES.CUSTOMER]: 'customer@aura.com',
      [ROLES.ADMIN]: 'admin@aura.com',
      [ROLES.MANAGER]: 'manager@aura.com',
      [ROLES.KITCHEN]: 'kitchen@aura.com',
      [ROLES.RECEPTIONIST]: 'reception@aura.com',
      [ROLES.WAITER]: 'waiter@aura.com'
    };
    setEmail(presetEmails[role] || role);
    setPassword('password123');
  };

  // Sign Up Handler
  const handleSignUpSubmit = (e) => {
    e.preventDefault();
    setError('');

    const cleanName = signUpData.fullName.trim();
    if (!cleanName || !/^[A-Za-z]+(?:\s+[A-Za-z]+)*$/.test(cleanName)) {
      setError('Full Name must contain only alphabets.');
      return;
    }
    const cleanEmail = signUpData.email.trim();
    if (!cleanEmail || !/^[A-Za-z0-9]+(?:[._%+-][A-Za-z0-9]+)*@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(cleanEmail) || /\.com.+$/i.test(cleanEmail)) {
      setError('Please enter a valid email address (e.g. name@example.com).');
      return;
    }
    if (!/^\d{10}$/.test(signUpData.phone)) {
      setError('Mobile Number must be exactly 10 digits.');
      return;
    }
    if (!signUpData.password || signUpData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (signUpData.password !== signUpData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const selectedRole = ROLES.CUSTOMER;
    const uniqueCustomerId = `cust-${cleanEmail.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
    saveCustomPassword(cleanEmail, signUpData.password);
    login(selectedRole, {
      id: uniqueCustomerId,
      name: cleanName,
      email: cleanEmail,
      phone: signUpData.phone,
      role: selectedRole,
      memberSince: 'Nov 2026'
    });
    setTimeout(() => {
      setLoading(false);
      redirectToRole(selectedRole);
    }, 150);
  };

  const openForgotPasswordModal = () => {
    setForgotModalOpen(true);
    setForgotStep(1);
    setForgotEmail(email.includes('@') ? email.trim() : '');
    setForgotOtp('');
    setForgotDemoOtp('');
    setForgotNewPassword('');
    setForgotConfirmPassword('');
    setShowForgotPassword(false);
    setShowForgotConfirmPassword(false);
    setForgotError('');
    setForgotInfo('');
  };

  const handleSendForgotOtp = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotInfo('');
    const cleanEmail = forgotEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setForgotError('Please enter a valid email address.');
      return;
    }
    setForgotLoading(true);
    const res = await authApi.sendPasswordResetOtp(cleanEmail);
    setForgotLoading(false);
    if (!res?.ok) {
      setForgotError(res?.error || 'Failed to send OTP. Please try again.');
      return;
    }
    const demoCode = res.data?.demoOtp || '';
    setForgotDemoOtp(demoCode);
    setForgotInfo(
      res.data?.emailSent
        ? `A 6-digit OTP has been sent to ${cleanEmail}.`
        : `OTP generated for ${cleanEmail}.${demoCode ? ` (OTP: ${demoCode})` : ''}`
    );
    setForgotStep(2);
  };

  const handleVerifyForgotOtp = async (e) => {
    e.preventDefault();
    setForgotError('');
    const cleanEmail = forgotEmail.trim().toLowerCase();
    const cleanOtp = forgotOtp.replace(/\D/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) {
      setForgotError('Please enter the 6-digit OTP code.');
      return;
    }
    setForgotLoading(true);
    const res = await authApi.verifyPasswordResetOtp(cleanEmail, cleanOtp);
    setForgotLoading(false);
    if (!res?.ok) {
      setForgotError(res?.error || 'Invalid or expired OTP.');
      return;
    }
    setForgotOtp(cleanOtp);
    setForgotInfo('OTP verified. Enter your new password below.');
    setForgotStep(3);
  };

  const handleResetForgotPassword = async (e) => {
    e.preventDefault();
    setForgotError('');
    const cleanEmail = forgotEmail.trim().toLowerCase();
    const cleanOtp = forgotOtp.replace(/\D/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) {
      setForgotError('Please enter the 6-digit OTP code.');
      return;
    }
    if (!forgotNewPassword || forgotNewPassword.length < 6) {
      setForgotError('New password must be at least 6 characters.');
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setForgotError('Passwords do not match.');
      return;
    }
    setForgotLoading(true);
    const res = await authApi.resetPasswordWithOtp(cleanEmail, cleanOtp, forgotNewPassword);
    setForgotLoading(false);
    if (!res?.ok) {
      setForgotError(res?.error || 'Could not reset password. Please try again.');
      return;
    }
    saveCustomPassword(cleanEmail, forgotNewPassword);
    setEmail(cleanEmail);
    setPassword('');
    setSelectedQuickRole(null);
    setForgotModalOpen(false);
    setSuccessMsg('Password changed successfully! You can now log in with your new password.');
  };

  const isCustomerAllowedRedirect = (path) => {
    if (!path || !path.startsWith('/')) return false;
    const blockedPrefixes = ['/admin', '/manager', '/kitchen', '/receptionist', '/waiter', '/users', '/login', '/register'];
    return !blockedPrefixes.some((prefix) => path.startsWith(prefix));
  };

  const redirectToRole = (role) => {
    if (role === ROLES.CUSTOMER) {
      navigate('/', { replace: true });
      return;
    }

    // If a valid redirectPath was present in URL query
    if (redirectPath) {
      if (role === ROLES.ADMIN) {
        if (redirectPath.startsWith('/admin')) {
          navigate(redirectPath);
          return;
        }
        navigate('/admin');
        return;
      }
      if (role === ROLES.MANAGER) {
        if (redirectPath.startsWith('/manager')) {
          navigate(redirectPath);
          return;
        }
        navigate('/manager');
        return;
      }
      if (role === ROLES.RECEPTIONIST) {
        if (redirectPath.startsWith('/receptionist')) {
          navigate(redirectPath);
          return;
        }
        navigate('/receptionist');
        return;
      }
      if (role === ROLES.KITCHEN) {
        if (redirectPath.startsWith('/kitchen')) {
          navigate(redirectPath);
          return;
        }
        navigate('/kitchen');
        return;
      }
      if (role === ROLES.WAITER) {
        if (redirectPath.startsWith('/waiter')) {
          navigate(redirectPath);
          return;
        }
        navigate('/waiter');
        return;
      }
    }

    switch (role) {
      case ROLES.ADMIN:
        navigate('/admin');
        break;
      case ROLES.MANAGER:
        navigate('/manager');
        break;
      case ROLES.KITCHEN:
        navigate('/kitchen');
        break;
      case ROLES.RECEPTIONIST:
        navigate('/receptionist');
        break;
      case ROLES.WAITER:
        navigate('/waiter');
        break;
      case ROLES.CUSTOMER:
      default:
        navigate('/');
        break;
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden overflow-y-auto flex flex-col sm:flex-row items-center justify-start sm:justify-center px-3.5 py-3 sm:p-6 bg-[#FAF7F2] font-hanken">
      
      {/* Background Image (Fixed & locked inside viewport) */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none">
        <img
          src="/login-bg-culinary.jpg"
          alt="Aura Dining culinary ambience"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/5" />
      </div>

      {/* Desktop Top Left Decorative Curved Maroon Header with Gold Border (sm+ only) */}
      <div className="hidden sm:block fixed top-0 left-0 w-80 h-38 z-10 pointer-events-none select-none">
        <svg
          viewBox="0 0 380 180"
          className="w-full h-full drop-shadow-md"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M 0,0 L 320,0 C 270,75 180,135 0,160 Z"
            fill="#671628"
          />
          <path
            d="M 320,0 C 270,75 180,135 0,160"
            stroke="#C8A66B"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Desktop Back to Website Pill Button (sm+ only, unchanged) */}
      <Link
        to="/"
        className="hidden sm:inline-flex fixed top-5 left-5 z-20 items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/45 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold backdrop-blur-xs transition-colors shadow-xs cursor-pointer hover:scale-105 active:scale-95"
      >
        <ArrowLeft className="w-3.5 h-3.5 text-white" />
        <span>Back to Website</span>
      </Link>

      {/* Mobile Top Action Bar (Cleanly aligned above card, never overlapped behind card) */}
      <div className="sm:hidden relative z-10 w-full max-w-[430px] flex items-center justify-between mb-2">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#C8A66B]/60 bg-[#671628] text-white text-[11px] font-semibold shadow-sm active:opacity-90"
        >
          <ArrowLeft className="w-3 h-3 text-white" />
          <span>Back to Website</span>
        </Link>
      </div>

      {/* Main Authentication Card */}
      <div className="relative z-10 max-w-[430px] w-full bg-[#FFFDFB] rounded-[22px] sm:rounded-[30px] shadow-[0_20px_50px_rgba(0,0,0,0.18)] border border-[#EFE5DC] px-4 py-4 sm:px-8 sm:py-7 my-auto">
        
        {/* Top Circular Maroon Logo with White Crossed Utensils */}
        <div className="text-center">
          <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-[#671628] text-white flex items-center justify-center mx-auto shadow-md shadow-[#671628]/25 shrink-0">
            <UtensilsCrossed className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
          </div>

          <h2 className="font-serif text-base sm:text-[22px] font-semibold text-[#671628] tracking-wide mt-1.5 sm:mt-2.5">
            Aura Dining
          </h2>

          <h1 className="font-serif text-[24px] sm:text-[32px] font-bold text-[#1F1A1B] leading-tight mt-0.5">
            {isSignUp ? 'Create Account' : 'Login'}
          </h1>

          <p className="text-[11px] sm:text-xs text-[#796B6E] mt-0.5 font-sans">
            {isSignUp 
              ? 'Join us and enjoy a delightful dining experience' 
              : 'Access your reservation account or portal dashboard'}
          </p>

          {/* Decorative Divider: Line with center maroon dot (Matching Reference Image) */}
          <div className="flex items-center justify-center my-2 sm:my-3 w-36 mx-auto">
            <div className="h-px bg-[#EADBCC] flex-1" />
            <div className="w-1.5 h-1.5 rounded-full bg-[#671628] mx-2 shrink-0" />
            <div className="h-px bg-[#EADBCC] flex-1" />
          </div>
        </div>

        {error && (
          <div className="p-2 rounded-xl bg-[#873C50]/10 border border-[#873C50]/30 text-xs text-[#671628] font-semibold text-center mb-2">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="p-2 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#065F46] font-semibold text-center mb-2 flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* -------------------- VIEW 1: LOGIN CARD -------------------- */}
        {!isSignUp ? (
          <div className="animate-in fade-in duration-150">
            {/* Notice Alert Banner */}
            <div className="mb-2 sm:mb-2.5 px-2.5 py-1 sm:px-3 sm:py-1.5 bg-[#FEECEC] border border-[#FCD6D6] rounded-xl flex items-center justify-center gap-1.5 text-center">
              <Lock className="w-3.5 h-3.5 text-[#671628] shrink-0" />
              <span className="text-[10.5px] sm:text-[11px] font-semibold text-[#671628]">
                Please log in to your Customer account to reserve a table.
              </span>
            </div>

            {/* One-Click Portal Testing Access Divider */}
            <div className="relative flex items-center justify-center my-2 sm:my-2.5">
              <div className="grow border-t border-[#EADBCC]" />
              <span className="px-2.5 text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-[#671628] font-sans">
                One-Click Portal Testing Access
              </span>
              <div className="grow border-t border-[#EADBCC]" />
            </div>

            {/* 6 Role Buttons (3 columns x 2 rows) */}
            <div className="grid grid-cols-3 gap-1.5 text-[11px]">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickRoleLogin(ROLES.CUSTOMER)}
                className="min-w-0 px-2 py-1.5 rounded-xl bg-white hover:bg-[#FAF0EB] text-[#2D2224] hover:text-[#671628] border border-[#EADBCC] font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-2xs sm:hover:scale-105 cursor-pointer group disabled:opacity-60"
              >
                <UserCheck className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                <span className="truncate">Customer</span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickRoleLogin(ROLES.ADMIN)}
                className="min-w-0 px-2 py-1.5 rounded-xl bg-white hover:bg-[#FAF0EB] text-[#2D2224] hover:text-[#671628] border border-[#EADBCC] font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-2xs sm:hover:scale-105 cursor-pointer group disabled:opacity-60"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                <span className="truncate">Admin</span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickRoleLogin(ROLES.MANAGER)}
                className="min-w-0 px-2 py-1.5 rounded-xl bg-white hover:bg-[#FAF0EB] text-[#2D2224] hover:text-[#671628] border border-[#EADBCC] font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-2xs sm:hover:scale-105 cursor-pointer group disabled:opacity-60"
              >
                <Briefcase className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                <span className="truncate">Manager</span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickRoleLogin(ROLES.KITCHEN)}
                className="min-w-0 px-2 py-1.5 rounded-xl bg-white hover:bg-[#FAF0EB] text-[#2D2224] hover:text-[#671628] border border-[#EADBCC] font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-2xs sm:hover:scale-105 cursor-pointer group disabled:opacity-60"
              >
                <ChefHat className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                <span className="truncate">Kitchen</span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickRoleLogin(ROLES.RECEPTIONIST)}
                className="min-w-0 px-2 py-1.5 rounded-xl bg-white hover:bg-[#FAF0EB] text-[#2D2224] hover:text-[#671628] border border-[#EADBCC] font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-2xs sm:hover:scale-105 cursor-pointer group disabled:opacity-60"
              >
                <ConciergeBell className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                <span className="truncate">Reception</span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickRoleLogin(ROLES.WAITER)}
                className="min-w-0 px-2 py-1.5 rounded-xl bg-white hover:bg-[#FAF0EB] text-[#2D2224] hover:text-[#671628] border border-[#EADBCC] font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-2xs sm:hover:scale-105 cursor-pointer group disabled:opacity-60"
              >
                <Users className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                <span className="truncate">Waiter</span>
              </button>
            </div>

            {/* Or Credentials Divider */}
            <div className="relative flex items-center justify-center my-2 sm:my-2.5">
              <div className="grow border-t border-[#EADBCC]" />
              <span className="px-2.5 text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-[#796B6E] font-sans">
                Or Credentials
              </span>
              <div className="grow border-t border-[#EADBCC]" />
            </div>

            {/* Login Form */}
            <form onSubmit={handleManualLogin} className="space-y-2 sm:space-y-2.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#2D2224] mb-1">
                  EMAIL OR USERNAME <span className="text-[#8B1D2C]">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#671628] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    type="text"
                    placeholder="admin"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full text-sm sm:text-xs rounded-xl border border-[#EADBCC] bg-[#FFFDFB] pl-11 pr-3 py-1.5 sm:py-2.5 text-[#2D2224] focus:outline-hidden focus:border-[#671628] focus:ring-1 focus:ring-[#671628] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#2D2224] mb-1">
                  PASSWORD
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#671628] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full text-sm sm:text-xs rounded-xl border border-[#EADBCC] bg-[#FFFDFB] pl-11 pr-11 py-1.5 sm:py-2.5 text-[#2D2224] focus:outline-hidden focus:border-[#671628] focus:ring-1 focus:ring-[#671628] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#796B6E] hover:text-[#2D2224] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between text-[11px] pt-0.5">
                <label className="flex items-center gap-1.5 cursor-pointer text-[#2D2224] select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-[#EADBCC] accent-[#671628] cursor-pointer"
                  />
                  <span>Remember Me</span>
                </label>
                <button
                  type="button"
                  onClick={openForgotPasswordModal}
                  className="text-[11px] font-medium text-[#2D2224] hover:text-[#671628] hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>

              {/* Submit Button: Login -> */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2 sm:py-2.5 rounded-xl bg-[#671628] hover:bg-[#521120] text-white font-medium text-xs sm:text-[13px] shadow-md shadow-[#671628]/25 flex items-center justify-center gap-1.5 transition-colors cursor-pointer mt-1.5 sm:mt-2.5 disabled:opacity-70"
              >
                <span>{loading ? 'Logging in...' : 'Login'}</span>
                {!loading && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            </form>

            {/* Bottom Footer: Switch to Sign Up */}
            <div className="relative flex items-center justify-center mt-2.5 sm:mt-3 pt-0.5 sm:pt-1">
              <div className="grow border-t border-[#EADBCC]" />
              <span className="px-2.5 sm:px-3 text-[11px] text-[#796B6E] whitespace-nowrap">
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setIsSignUp(true);
                  }}
                  className="font-bold text-[#671628] hover:underline cursor-pointer"
                >
                  Sign Up
                </button>
              </span>
              <div className="grow border-t border-[#EADBCC]" />
            </div>
          </div>
        ) : (
          /* -------------------- VIEW 2: SIGN UP CARD (MATCHING REFERENCE IMAGE) -------------------- */
          <div className="animate-in fade-in duration-150">
            <form onSubmit={handleSignUpSubmit} className="space-y-3 pt-1" autoComplete="off" noValidate>
              
              {/* Full Name */}
              <div className="relative">
                <User className="w-4 h-4 text-[#671628] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  dir="ltr"
                  placeholder="Full Name *"
                  value={signUpData.fullName}
                  onChange={(e) => setSignUpData({ ...signUpData, fullName: e.target.value.replace(/[^A-Za-z\s]/g, '') })}
                  required
                  autoComplete="off"
                  className="w-full text-left text-base sm:text-xs rounded-xl border border-[#EADBCC] bg-[#FFFDFB] pl-11 pr-3 py-2 sm:py-2.5 text-[#2D2224] placeholder:text-[#524346] placeholder:font-normal focus:outline-hidden focus:border-[#671628] focus:ring-1 focus:ring-[#671628] transition-colors"
                />
              </div>

              {/* Email Address */}
              <div className="relative">
                <Mail className="w-4 h-4 text-[#671628] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  dir="ltr"
                  placeholder="Email Address *"
                  value={signUpData.email}
                  onChange={(e) => {
                    const noSpace = e.target.value.replace(/\s/g, '');
                    const atIdx = noSpace.indexOf('@');
                    const sanitized = atIdx === -1
                      ? noSpace
                      : `${noSpace.slice(0, atIdx)}@${noSpace.slice(atIdx + 1).replace(/(\.com).*$/i, '$1')}`;
                    setSignUpData({ ...signUpData, email: sanitized });
                  }}
                  required
                  autoComplete="off"
                  className="w-full text-left text-base sm:text-xs rounded-xl border border-[#EADBCC] bg-[#FFFDFB] pl-11 pr-3 py-2 sm:py-2.5 text-[#2D2224] placeholder:text-[#524346] placeholder:font-normal focus:outline-hidden focus:border-[#671628] focus:ring-1 focus:ring-[#671628] transition-colors"
                />
              </div>

              {/* Mobile Number */}
              <div className="relative">
                <Phone className="w-4 h-4 text-[#671628] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="Mobile Number *"
                  value={signUpData.phone}
                  onChange={(e) => setSignUpData({ ...signUpData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                  required
                  autoComplete="off"
                  className="w-full text-base sm:text-xs rounded-xl border border-[#EADBCC] bg-[#FFFDFB] pl-11 pr-3 py-2 sm:py-2.5 text-[#2D2224] placeholder:text-[#524346] placeholder:font-normal focus:outline-hidden focus:border-[#671628] focus:ring-1 focus:ring-[#671628] transition-colors"
                />
              </div>

              {/* Password */}
              <div className="relative">
                <Lock className="w-4 h-4 text-[#671628] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showSignUpPassword ? 'text' : 'password'}
                  placeholder="Password *"
                  value={signUpData.password}
                  onChange={(e) => setSignUpData({ ...signUpData, password: e.target.value })}
                  required
                  autoComplete="new-password"
                  className="w-full text-base sm:text-xs rounded-xl border border-[#EADBCC] bg-[#FFFDFB] pl-11 pr-11 py-2 sm:py-2.5 text-[#2D2224] placeholder:text-[#524346] placeholder:font-normal focus:outline-hidden focus:border-[#671628] focus:ring-1 focus:ring-[#671628] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowSignUpPassword(!showSignUpPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#796B6E] hover:text-[#2D2224] cursor-pointer"
                >
                  {showSignUpPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Confirm Password */}
              <div className="relative">
                <Lock className="w-4 h-4 text-[#671628] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showSignUpConfirmPassword ? 'text' : 'password'}
                  placeholder="Confirm Password *"
                  value={signUpData.confirmPassword}
                  onChange={(e) => setSignUpData({ ...signUpData, confirmPassword: e.target.value })}
                  required
                  autoComplete="new-password"
                  className="w-full text-base sm:text-xs rounded-xl border border-[#EADBCC] bg-[#FFFDFB] pl-11 pr-11 py-2 sm:py-2.5 text-[#2D2224] placeholder:text-[#524346] placeholder:font-normal focus:outline-hidden focus:border-[#671628] focus:ring-1 focus:ring-[#671628] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowSignUpConfirmPassword(!showSignUpConfirmPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#796B6E] hover:text-[#2D2224] cursor-pointer"
                >
                  {showSignUpConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Submit Button: Create Account -> */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-[#671628] hover:bg-[#521120] text-white font-medium text-xs sm:text-[13px] shadow-md shadow-[#671628]/25 flex items-center justify-center gap-1.5 transition-colors cursor-pointer mt-3 disabled:opacity-70"
              >
                <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
                {!loading && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            </form>

            {/* Bottom Footer: Switch to Login */}
            <div className="relative flex items-center justify-center mt-3 pt-1">
              <div className="grow border-t border-[#EADBCC]" />
              <span className="px-3 text-[11px] text-[#796B6E]">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setIsSignUp(false);
                  }}
                  className="font-bold text-[#671628] hover:underline cursor-pointer"
                >
                  Login
                </button>
              </span>
              <div className="grow border-t border-[#EADBCC]" />
            </div>
          </div>
        )}

      </div>

      {/* Forgot Password 3-Step OTP Modal */}
      {forgotModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setForgotModalOpen(false)}
        >
          <div
            className="bg-[#FFFDFB] rounded-2xl max-w-md w-full border border-[#EFE5DC] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#671628] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-4 h-4 text-[#FABE24]" />
                <div>
                  <h3 className="font-serif text-lg font-bold leading-tight text-white">Reset Password</h3>
                  <p className="text-[11px] text-white/80">
                    {forgotStep === 1
                      ? 'Step 1 of 2 • Enter your email to receive OTP'
                      : 'Step 2 of 2 • Enter OTP & set new password'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setForgotModalOpen(false)}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close reset password modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {forgotError && (
                <div className="p-2.5 rounded-xl bg-[#FEECEC] border border-[#FCD6D6] text-xs font-semibold text-[#671628] text-center">
                  {forgotError}
                </div>
              )}

              {forgotInfo && (
                <div className="p-2.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#065F46] text-center">
                  {forgotInfo}
                </div>
              )}

              {forgotStep === 1 && (
                <form onSubmit={handleSendForgotOtp} className="space-y-3.5" noValidate>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#2D2224] mb-1">
                      Registered Email Address <span className="text-[#8B1D2C]">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#671628] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="email"
                        placeholder="name@example.com"
                        value={forgotEmail}
                        onChange={(e) => {
                          setForgotError('');
                          setForgotEmail(e.target.value.replace(/\s/g, ''));
                        }}
                        required
                        className="w-full text-sm sm:text-xs rounded-xl border border-[#EADBCC] bg-white pl-10 pr-3 py-2.5 text-[#2D2224] focus:outline-hidden focus:border-[#671628] focus:ring-1 focus:ring-[#671628]"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setForgotModalOpen(false)}
                      className="px-4 py-2.5 rounded-xl border border-[#EADBCC] text-xs font-semibold text-[#796B6E] hover:bg-[#FAF7F2] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={forgotLoading}
                      className="flex-1 py-2.5 rounded-xl bg-[#671628] hover:bg-[#521120] text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-70"
                    >
                      {forgotLoading ? 'Sending OTP...' : 'Send OTP to Email'}
                    </button>
                  </div>
                </form>
              )}

              {forgotStep === 2 && (
                <form onSubmit={handleResetForgotPassword} className="space-y-3" noValidate>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#2D2224] mb-1">
                      Enter 6-Digit OTP <span className="text-[#8B1D2C]">*</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="Enter 6-digit OTP"
                      value={forgotOtp}
                      onChange={(e) => {
                        setForgotError('');
                        setForgotOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                      }}
                      required
                      className="w-full text-center tracking-[0.4em] font-mono font-bold text-base rounded-xl border border-[#EADBCC] bg-white px-4 py-2 text-[#2D2224] focus:outline-hidden focus:border-[#671628] focus:ring-1 focus:ring-[#671628]"
                    />
                    {forgotDemoOtp && (
                      <p className="text-[11px] text-[#796B6E] mt-1 text-center">
                        OTP: <strong className="text-[#671628]">{forgotDemoOtp}</strong>
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#2D2224] mb-1">
                      New Password (Min 6 characters) <span className="text-[#8B1D2C]">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#671628] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showForgotPassword ? 'text' : 'password'}
                        minLength={6}
                        placeholder="Minimum 6 characters"
                        value={forgotNewPassword}
                        onChange={(e) => {
                          setForgotError('');
                          setForgotNewPassword(e.target.value);
                        }}
                        required
                        className="w-full text-sm sm:text-xs rounded-xl border border-[#EADBCC] bg-white pl-10 pr-10 py-2.5 text-[#2D2224] focus:outline-hidden focus:border-[#671628] focus:ring-1 focus:ring-[#671628]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowForgotPassword(!showForgotPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#796B6E] hover:text-[#2D2224] cursor-pointer"
                      >
                        {showForgotPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#2D2224] mb-1">
                      Confirm Password <span className="text-[#8B1D2C]">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#671628] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showForgotConfirmPassword ? 'text' : 'password'}
                        minLength={6}
                        placeholder="Re-enter new password"
                        value={forgotConfirmPassword}
                        onChange={(e) => {
                          setForgotError('');
                          setForgotConfirmPassword(e.target.value);
                        }}
                        required
                        className="w-full text-sm sm:text-xs rounded-xl border border-[#EADBCC] bg-white pl-10 pr-10 py-2.5 text-[#2D2224] focus:outline-hidden focus:border-[#671628] focus:ring-1 focus:ring-[#671628]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowForgotConfirmPassword(!showForgotConfirmPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#796B6E] hover:text-[#2D2224] cursor-pointer"
                      >
                        {showForgotConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep(1);
                        setForgotError('');
                        setForgotInfo('');
                      }}
                      className="text-[#796B6E] hover:text-[#671628] font-medium cursor-pointer"
                    >
                      Change Email
                    </button>
                    <button
                      type="button"
                      disabled={forgotLoading}
                      onClick={handleSendForgotOtp}
                      className="text-[#671628] font-bold hover:underline cursor-pointer disabled:opacity-60"
                    >
                      Resend OTP
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="w-full py-2.5 rounded-xl bg-[#671628] hover:bg-[#521120] text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-70"
                  >
                    {forgotLoading ? 'Updating Password...' : 'Change Password'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginPage;
