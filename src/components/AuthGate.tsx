import {
  applyActionCode,
  confirmPasswordReset,
  verifyPasswordResetCode,
} from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSalon } from '../context/SalonContext';
import { STUDIO_IMAGES } from '../data/seedData';
import { auth, firebaseProjectInfo, mapAuthErrorMessage } from '../lib/firebase';
import { FIELD_LIMITS } from '../types';

type AuthMode = 'login' | 'signup' | 'forgot' | 'action-reset' | 'action-verify';

interface AuthGateProps {
  initialAdminMode?: boolean;
  onAdminModeChange?: (isAdminMode: boolean) => void;
  onOpenCookieSettings?: () => void;
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.6 7.4l3.2 2.4C7.7 7.6 9.7 6 12 6c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5c-3.7 0-6.9 2.1-8.4 4.9z"
        opacity="0"
      />
      <path
        fill="#4285F4"
        d="M21.1 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.4-1.2 2.5-2.3 3.2l3.1 2.4c1.8-1.7 2.9-4.1 2.9-7.9z"
      />
      <path
        fill="#FBBC05"
        d="M6.1 14.4c-.2-.7-.4-1.5-.4-2.4s.2-1.7.4-2.4L2.9 7.1C2.3 8.6 1.9 10.2 1.9 12s.4 3.4 1 4.9l3.2-2.5z"
      />
      <path
        fill="#34A853"
        d="M12 21.5c2.6 0 4.8-.9 6.4-2.4l-3.1-2.4c-.9.6-2 1-3.3 1-2.6 0-4.9-1.8-5.7-4.2l-3.2 2.5c1.5 3.3 4.8 5.5 8.9 5.5z"
      />
    </svg>
  );
}

function getPasswordStrength(password: string): {
  score: number;
  label: string;
  barClass: string;
} {
  if (!password) return { score: 0, label: '', barClass: 'bg-[#F5A2BC]/40' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak', barClass: 'bg-[#E83E75]' };
  if (score === 2) return { score: 2, label: 'Fair', barClass: 'bg-[#F16B55]' };
  if (score === 3) return { score: 3, label: 'Strong', barClass: 'bg-[#D48A6A]' };
  return { score: 4, label: 'Excellent', barClass: 'bg-[#2E7D5B]' };
}

export function AuthGate({
  initialAdminMode = false,
  onAdminModeChange,
  onOpenCookieSettings,
}: AuthGateProps) {
  const {
    user,
    needsEmailVerification,
    adminPortalMode,
    authError,
    authProviderDisabled,
    authUnauthorizedDomain,
    sessionNotice,
    clearAuthError,
    clearSessionNotice,
    refreshAdminPortalStatus,
    loginAdminPortal,
    claimAdminPortal,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    sendPasswordReset,
    resendVerificationEmail,
    refreshAuthUser,
    logout,
  } = useSalon();

  const [adminMode, setAdminMode] = useState(initialAdminMode);
  const [mode, setMode] = useState<AuthMode>('login');
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Feedback & busy states
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [copiedDomain, setCopiedDomain] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);

  // Email verification screen state
  const [resendCooldown, setResendCooldown] = useState(0);
  const [checkingVerify, setCheckingVerify] = useState(false);

  // Firebase email action link (?mode=resetPassword|verifyEmail&oobCode=...)
  const [oobCode, setOobCode] = useState<string | null>(null);
  const [actionEmail, setActionEmail] = useState<string>('');
  const [actionDone, setActionDone] = useState<string | null>(null);

  useEffect(() => {
    setAdminMode(initialAdminMode);
    if (initialAdminMode && mode === 'signup') {
      setMode('login');
    }
  }, [initialAdminMode, mode]);

  // Fetch server-side admin portal mode whenever Admin Portal view is opened
  useEffect(() => {
    if (!adminMode) return;
    void refreshAdminPortalStatus();
  }, [adminMode, refreshAdminPortalStatus]);

  // Handle Firebase email action codes if user lands from reset/verification link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const linkMode = params.get('mode');
    const code = params.get('oobCode');
    if (!linkMode || !code) return;

    if (linkMode === 'resetPassword') {
      setOobCode(code);
      setMode('action-reset');
      setBusy(true);
      verifyPasswordResetCode(auth, code)
        .then((verifiedEmail) => {
          setActionEmail(verifiedEmail);
        })
        .catch((err) => {
          setLocalError(mapAuthErrorMessage(err).message);
        })
        .finally(() => setBusy(false));
    } else if (linkMode === 'verifyEmail') {
      setMode('action-verify');
      setBusy(true);
      applyActionCode(auth, code)
        .then(async () => {
          setActionDone('Your email address has been verified. You can now sign in.');
          if (auth.currentUser) {
            await refreshAuthUser();
          }
          window.history.replaceState(null, '', `${window.location.pathname}#login`);
        })
        .catch((err) => {
          setLocalError(mapAuthErrorMessage(err).message);
        })
        .finally(() => setBusy(false));
    }
  }, [refreshAuthUser]);

  // Resend verification cooldown ticker
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendCooldown]);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setLocalError(null);
    setInfoMessage(null);
    setResetSentTo(null);
    setActionDone(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    clearAuthError();
    clearSessionNotice();
  };

  const toggleAdminPortal = () => {
    const next = !adminMode;
    setAdminMode(next);
    onAdminModeChange?.(next);
    if (next) {
      setMode('login');
    }
    setLocalError(null);
    setInfoMessage(null);
    setAdminPassword('');
    setAdminConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    clearAuthError();
  };

  const handleAdminPortalSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setInfoMessage(null);

    const cleanUser = adminUsername.trim();
    if (!/^[a-zA-Z0-9._-]{3,48}$/.test(cleanUser)) {
      setLocalError(
        'Username must be 3–48 characters using letters, numbers, dots, underscores, or hyphens.',
      );
      return;
    }

    if (adminPortalMode === 'unclaimed') {
      if (adminPassword.length < 6) {
        setLocalError('Admin password must be at least 6 characters.');
        return;
      }
      if (adminPassword !== adminConfirmPassword) {
        setLocalError('Passwords do not match. Please re-enter to confirm.');
        return;
      }
      setBusy(true);
      try {
        const res = await claimAdminPortal(cleanUser, adminPassword);
        if (!res.ok && res.error) {
          setLocalError(res.error);
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!adminPassword) {
      setLocalError('Please enter your admin password.');
      return;
    }

    setBusy(true);
    try {
      const res = await loginAdminPortal(cleanUser, adminPassword);
      if (!res.ok && res.error) {
        setLocalError(res.error);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setInfoMessage(null);

    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setLocalError('Please enter your password.');
      return;
    }

    setBusy(true);
    try {
      const res = await loginWithEmail(cleanEmail, password);
      if (!res.ok && res.error) {
        setLocalError(res.error);
      } else if (res.needsVerification) {
        setInfoMessage('Please verify your email address before entering the studio.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setInfoMessage(null);

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();

    if (cleanName.length < FIELD_LIMITS.user.fullNameMin) {
      setLocalError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < FIELD_LIMITS.user.passwordMin) {
      setLocalError(
        `Password must be at least ${FIELD_LIMITS.user.passwordMin} characters long.`,
      );
      return;
    }
    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setLocalError('Password must include at least one letter and one number.');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match. Please re-enter to confirm.');
      return;
    }

    setBusy(true);
    try {
      const res = await registerWithEmail(cleanName, cleanEmail, password);
      if (!res.ok && res.error) {
        setLocalError(res.error);
      } else {
        setResendCooldown(45);
        setInfoMessage(
          'Account created! We sent a verification link to your inbox. Verify your email to unlock the full website.',
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setInfoMessage(null);

    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setLocalError('Please enter your registered email address.');
      return;
    }

    setBusy(true);
    try {
      const res = await sendPasswordReset(cleanEmail);
      if (res.ok) {
        setResetSentTo(cleanEmail);
      } else if (res.error) {
        setLocalError(res.error);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!oobCode) {
      setLocalError('Reset code is missing. Please request a new password reset link.');
      return;
    }
    if (password.length < FIELD_LIMITS.user.passwordMin) {
      setLocalError(
        `Password must be at least ${FIELD_LIMITS.user.passwordMin} characters long.`,
      );
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      await confirmPasswordReset(auth, oobCode, password);
      setActionDone('Your password has been updated. Sign in with your new password.');
      setEmail(actionEmail || email);
      setPassword('');
      setConfirmPassword('');
      window.history.replaceState(null, '', `${window.location.pathname}#login`);
    } catch (err) {
      setLocalError(mapAuthErrorMessage(err).message);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (googleBusy) return;
    setLocalError(null);
    setInfoMessage(null);
    setCopiedDomain(false);
    setGoogleBusy(true);
    try {
      const res = await loginWithGoogle();
      if (!res.ok && res.error) {
        setLocalError(res.error);
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleCopyHostname = async () => {
    if (typeof window === 'undefined' || !window.location.hostname) return;
    try {
      await navigator.clipboard.writeText(window.location.hostname);
      setCopiedDomain(true);
      window.setTimeout(() => setCopiedDomain(false), 2500);
    } catch {
      // Ignore clipboard denials in restricted frames
    }
  };

  const handleCheckVerification = async () => {
    setLocalError(null);
    setInfoMessage(null);
    setCheckingVerify(true);
    try {
      const res = await refreshAuthUser();
      if (res.error) {
        setLocalError(res.error);
      } else if (!res.verified) {
        setLocalError(
          'Your email is not verified yet. Please click the verification link in your inbox (or spam folder), then try again.',
        );
      }
    } finally {
      setCheckingVerify(false);
    }
  };

  const handleResendVerification = async () => {
    if (resendCooldown > 0) return;
    setLocalError(null);
    setInfoMessage(null);
    setBusy(true);
    try {
      const res = await resendVerificationEmail();
      if (res.ok) {
        setResendCooldown(45);
        setInfoMessage('A fresh verification email has been sent to your inbox.');
      } else if (res.error) {
        setLocalError(res.error);
      }
    } finally {
      setBusy(false);
    }
  };

  const activeError = localError || authError;

  const fieldInputCls =
    'w-full min-h-[46px] bg-white/92 border border-[#F5A2BC]/65 rounded-xl pl-11 pr-4 text-sm text-[#391725] placeholder:text-[#825A6A]/65 focus:border-[#E83E75] focus:ring-2 focus:ring-[#E83E75]/15 focus:outline-none transition-all';
  const fieldInputPassCls =
    'w-full min-h-[46px] bg-white/92 border border-[#F5A2BC]/65 rounded-xl pl-11 pr-12 text-sm text-[#391725] placeholder:text-[#825A6A]/65 focus:border-[#E83E75] focus:ring-2 focus:ring-[#E83E75]/15 focus:outline-none transition-all';
  const fieldLabelCls =
    'block font-subheading text-[12px] font-bold tracking-[0.02em] text-[#391725] mb-1.5';

  return (
    <div className="min-h-[100dvh] w-full relative overflow-x-clip bg-[#FFF7F4] text-[#391725] flex items-start lg:items-center justify-center px-3.5 sm:px-6 lg:px-10 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[calc(7.5rem+env(safe-area-inset-bottom))] sm:py-10 sm:pb-28 lg:py-10">
      {/* Luminous Sunlit Beauty Background Image + Light Luxury Veil */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
        <img
          src={STUDIO_IMAGES.salonInterior}
          alt=""
          className="h-full w-full object-cover object-center opacity-[0.22] scale-[1.03]"
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(255,247,244,0.92)_0%,rgba(252,225,232,0.74)_52%,rgba(255,247,244,0.94)_100%)]" />
        <div className="animate-float-slow absolute -top-28 -left-24 h-[460px] w-[460px] rounded-full blur-[130px] opacity-65 bg-[radial-gradient(circle,#F5A2BC_0%,#FCE1E8_55%,transparent_78%)]" />
        <div className="animate-float-alt absolute -bottom-32 -right-24 h-[520px] w-[520px] rounded-full blur-[140px] opacity-55 bg-[radial-gradient(circle,#E9BFA2_0%,#FCE1E8_58%,transparent_80%)]" />
      </div>

      {/* Main Split Luxury Container */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[1160px] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
      >
        {/* Left Editorial Showcase Column (Desktop) */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between pr-4">
          <div className="mb-8">
            <p className="font-subheading text-[11px] font-bold uppercase tracking-[0.22em] text-[#E83E75] mb-3">
              Private Client Atelier · Pakistan
            </p>
            <h1 className="heading-extrabold text-[46px] xl:text-[54px] leading-[0.98] text-[#391725] mb-4">
              Noor Makeover{' '}
              <span className="noor-gradient-text">Studio.</span>
            </h1>
            <p className="text-[15px] leading-[1.72] text-[#5C3847] max-w-[440px]">
              Where beauty becomes an art. Sign in or create your personal studio account
              to explore our signature bridal &amp; glam services, lookbook gallery, and
              private WhatsApp concierge.
            </p>
          </div>

          {/* Layered Editorial Beauty Photography Composition */}
          <div className="relative w-full max-w-[460px] pt-2 pb-6">
            <div className="relative rounded-3xl overflow-hidden border border-white/90 bg-white/80 p-2.5 shadow-[0_28px_64px_-28px_rgba(57,23,37,0.28)]">
              <div className="aspect-[4/4.3] rounded-2xl overflow-hidden bg-[#FCE1E8]/50">
                <img
                  src={STUDIO_IMAGES.heroBridal}
                  alt="Sunlit Pakistani bridal makeover artistry at Noor Makeover Studio"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="pt-3 pb-1 px-2 flex items-center justify-between text-xs">
                <span className="font-subheading font-bold text-[#391725]">
                  Bridal &amp; Couture Glam
                </span>
                <span className="text-[#825A6A]">Verified Members Only</span>
              </div>
            </div>

            {/* Floating Cosmetics Frame */}
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.22, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="absolute -bottom-2 -right-8 w-48 rounded-2xl border border-white/95 bg-white/88 backdrop-blur-md p-2 shadow-[0_22px_48px_-18px_rgba(232,62,117,0.3)]"
            >
              <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#FCE1E8]/40">
                <img
                  src={STUDIO_IMAGES.heroCosmetics}
                  alt="Luxury rose lip gloss, brushes, and peonies"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="px-1.5 pt-2 pb-0.5 flex items-center gap-2">
                <span className="noor-icon-squircle-accent h-6 w-6 inline-flex items-center justify-center text-white shrink-0">
                  <Sparkles className="h-3 w-3" />
                </span>
                <span className="font-subheading text-[11px] font-bold text-[#391725] leading-tight">
                  36 Curated Services
                </span>
              </div>
            </motion.div>
          </div>

          <div className="mt-6 h-px w-48 noor-champagne-line" aria-hidden="true" />
        </div>

        {/* Right Frosted Glass Authentication Card */}
        <div className="lg:col-span-6 w-full max-w-[490px] mx-auto">
          {/* Mobile Brand Header */}
          <div className="lg:hidden text-center mb-4 sm:mb-6">
            <p className="font-subheading text-[11px] font-bold uppercase tracking-[0.18em] text-[#E83E75] mb-1">
              Where Beauty Becomes an Art
            </p>
            <h1 className="heading-extrabold text-[1.85rem] sm:text-4xl leading-[1.06] text-[#391725]">
              Noor Makeover Studio
            </h1>
          </div>

          <div className="relative noor-glass rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-9 overflow-hidden shadow-[0_30px_80px_-28px_rgba(57,23,37,0.22)]">
            <div
              aria-hidden="true"
              className="h-[2px] w-full noor-gradient-line absolute top-0 left-0"
            />

            {/* Card Header Badge */}
            <div className="flex items-center justify-between gap-2.5 mb-5 sm:mb-6">
              <div className="inline-flex items-center gap-3 min-w-0">
                <span className="noor-icon-squircle-accent h-10 w-10 sm:h-11 sm:w-11 inline-flex items-center justify-center text-white shrink-0">
                  {needsEmailVerification ? (
                    <MailCheck className="h-5 w-5" />
                  ) : adminMode ? (
                    <ShieldCheck className="h-5 w-5" />
                  ) : mode === 'forgot' || mode === 'action-reset' ? (
                    <KeyRound className="h-5 w-5" />
                  ) : (
                    <Lock className="h-5 w-5" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="font-subheading text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#E83E75] truncate">
                    {needsEmailVerification
                      ? 'Email Verification'
                      : adminMode
                        ? 'Authorized Staff Only'
                        : 'Member Access'}
                  </p>
                  <p className="font-display text-base sm:text-lg font-bold text-[#391725] leading-tight truncate">
                    Noor Makeover Studio
                  </p>
                </div>
              </div>

              {adminMode && !needsEmailVerification && (
                <button
                  type="button"
                  onClick={toggleAdminPortal}
                  className="font-subheading text-xs font-bold text-[#5C3847] hover:text-[#E83E75] inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Client Login</span>
                </button>
              )}
            </div>

            {/* Session Notice (e.g., logged out or expired) */}
            {sessionNotice && (
              <div
                role="status"
                className="mb-5 rounded-xl border border-[#E9BFA2] bg-white/90 px-4 py-3 text-xs font-medium text-[#391725] flex items-start justify-between gap-3"
              >
                <span>{sessionNotice}</span>
                <button
                  type="button"
                  onClick={clearSessionNotice}
                  className="text-[#825A6A] hover:text-[#391725] font-subheading font-bold cursor-pointer shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Global Info Notice */}
            {infoMessage && (
              <div
                role="status"
                className="mb-5 rounded-xl border border-[#E9BFA2] bg-[#FFF7F4] px-4 py-3 text-xs font-medium text-[#391725] leading-relaxed"
              >
                {infoMessage}
              </div>
            )}

            {/* Error Alert */}
            {activeError && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-[#E83E75]/50 bg-[#FCE1E8]/80 px-4 py-3 text-xs font-medium text-[#7A1436] leading-relaxed space-y-2"
              >
                <p>{activeError}</p>
                {authProviderDisabled && (
                  <a
                    href={firebaseProjectInfo.authProvidersConsoleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-subheading font-bold text-[#E83E75] underline underline-offset-4 hover:text-[#391725]"
                  >
                    <span>Open Firebase Sign-in Providers Console</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {authUnauthorizedDomain && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => void handleCopyHostname()}
                      className="font-subheading font-bold text-[#391725] bg-white/90 border border-[#F5A2BC] rounded-md px-2.5 py-1 hover:border-[#E83E75] cursor-pointer"
                    >
                      {copiedDomain ? 'Domain Copied!' : `Copy ${window.location.hostname}`}
                    </button>
                    <a
                      href={firebaseProjectInfo.authorizedDomainsConsoleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-subheading font-bold text-[#E83E75] underline underline-offset-4 hover:text-[#391725]"
                    >
                      <span>Authorized Domains</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <a
                      href={firebaseProjectInfo.oauthAudienceConsoleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-subheading font-bold text-[#E83E75] underline underline-offset-4 hover:text-[#391725]"
                    >
                      <span>Publish OAuth App</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
              </div>
            )}

            <AnimatePresence mode="wait">
              {/* MANDATORY EMAIL VERIFICATION SCREEN */}
              {needsEmailVerification && user ? (
                <motion.div
                  key="verify-gate"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.24 }}
                  className="space-y-5"
                >
                  <div>
                    <h2 className="heading-extrabold text-2xl sm:text-3xl text-[#391725] mb-2">
                      Verify Your Email
                    </h2>
                    <p className="text-sm leading-[1.68] text-[#5C3847]">
                      Welcome{user.displayName ? `, ${user.displayName}` : ''}. We sent a
                      verification link to{' '}
                      <strong className="font-subheading text-[#391725]">
                        {user.email}
                      </strong>
                      . Please verify your email address before entering Noor Makeover
                      Studio.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#FCE1E8]/45 border border-[#F5A2BC]/55 p-4 text-xs text-[#5C3847] leading-relaxed">
                    Check your inbox and spam/promotions folder for the link from
                    Firebase Auth. Once clicked, tap the button below to immediately
                    refresh your verified session.
                  </div>

                  <div className="space-y-3 pt-1">
                    <button
                      type="button"
                      disabled={checkingVerify}
                      onClick={handleCheckVerification}
                      className="w-full min-h-[48px] noor-cta-primary rounded-xl px-5 py-3 text-xs uppercase tracking-[0.1em] text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${checkingVerify ? 'animate-spin' : ''}`}
                      />
                      <span>
                        {checkingVerify
                          ? 'Checking Status...'
                          : "I've Verified My Email"}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={busy || resendCooldown > 0}
                      onClick={handleResendVerification}
                      className="w-full min-h-[46px] noor-cta-secondary rounded-xl px-5 py-3 text-xs uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
                    >
                      <Mail className="h-4 w-4 text-[#E83E75]" />
                      <span>
                        {resendCooldown > 0
                          ? `Resend Link in ${resendCooldown}s`
                          : busy
                            ? 'Sending...'
                            : 'Resend Verification Email'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void logout('Signed out. You can sign in with another account.')}
                      className="w-full py-2.5 font-subheading text-xs font-bold text-[#825A6A] hover:text-[#E83E75] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign Out &amp; Use Another Account</span>
                    </button>
                  </div>
                </motion.div>
              ) : mode === 'action-verify' ? (
                <motion.div
                  key="action-verify"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-5 text-center py-4"
                >
                  <span className="noor-icon-squircle-accent h-14 w-14 mx-auto inline-flex items-center justify-center text-white">
                    <CheckCircle2 className="h-7 w-7" />
                  </span>
                  <h2 className="heading-extrabold text-2xl text-[#391725]">
                    {busy ? 'Verifying Email...' : actionDone ? 'Email Verified' : 'Verification Issue'}
                  </h2>
                  <p className="text-sm text-[#5C3847] leading-relaxed">
                    {busy
                      ? 'Confirming your verification code securely...'
                      : actionDone || 'Unable to verify this link. Please sign in to request a new link.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="w-full min-h-[46px] noor-cta-primary rounded-xl px-5 py-3 text-xs uppercase tracking-[0.1em] text-white cursor-pointer"
                  >
                    Continue to Sign In
                  </button>
                </motion.div>
              ) : mode === 'action-reset' ? (
                <motion.div
                  key="action-reset"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-5"
                >
                  {actionDone ? (
                    <div className="space-y-4 text-center py-3">
                      <span className="noor-icon-squircle-accent h-14 w-14 mx-auto inline-flex items-center justify-center text-white">
                        <CheckCircle2 className="h-7 w-7" />
                      </span>
                      <h2 className="heading-extrabold text-2xl text-[#391725]">
                        Password Updated
                      </h2>
                      <p className="text-sm text-[#5C3847]">{actionDone}</p>
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="w-full min-h-[46px] noor-cta-primary rounded-xl px-5 py-3 text-xs uppercase tracking-[0.1em] text-white cursor-pointer"
                      >
                        Sign In Now
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleConfirmResetSubmit} className="space-y-4">
                      <div>
                        <h2 className="heading-extrabold text-2xl sm:text-3xl text-[#391725] mb-1.5">
                          Set New Password
                        </h2>
                        <p className="text-sm text-[#5C3847]">
                          {actionEmail
                            ? `Choose a strong new password for ${actionEmail}.`
                            : 'Choose a strong new password for your account.'}
                        </p>
                      </div>

                      <div>
                        <label htmlFor="reset-new-pass" className={fieldLabelCls}>
                          New Password
                        </label>
                        <div className="relative">
                          <Lock className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="reset-new-pass"
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={FIELD_LIMITS.user.passwordMin}
                            maxLength={FIELD_LIMITS.user.passwordMax}
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="At least 8 characters"
                            className={fieldInputPassCls}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#825A6A] hover:text-[#391725] cursor-pointer"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="reset-confirm-pass" className={fieldLabelCls}>
                          Confirm New Password
                        </label>
                        <div className="relative">
                          <Lock className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="reset-confirm-pass"
                            type={showConfirmPassword ? 'text' : 'password'}
                            required
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter your new password"
                            className={fieldInputPassCls}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword((v) => !v)}
                            aria-label={
                              showConfirmPassword ? 'Hide password' : 'Show password'
                            }
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#825A6A] hover:text-[#391725] cursor-pointer"
                          >
                            {showConfirmPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={busy}
                        className="w-full min-h-[48px] noor-cta-primary rounded-xl px-6 py-3 text-xs uppercase tracking-[0.1em] text-white cursor-pointer disabled:opacity-60"
                      >
                        {busy ? 'Updating Password...' : 'Save New Password'}
                      </button>

                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="w-full py-2 font-subheading text-xs font-bold text-[#825A6A] hover:text-[#391725] cursor-pointer"
                      >
                        Back to Sign In
                      </button>
                    </form>
                  )}
                </motion.div>
              ) : mode === 'forgot' ? (
                <motion.div
                  key="forgot-form"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-5"
                >
                  {resetSentTo ? (
                    <div className="space-y-4 text-center py-2">
                      <span className="noor-icon-squircle-accent h-14 w-14 mx-auto inline-flex items-center justify-center text-white">
                        <MailCheck className="h-6 w-6" />
                      </span>
                      <h2 className="heading-extrabold text-2xl text-[#391725]">
                        Reset Link Sent
                      </h2>
                      <p className="text-sm text-[#5C3847] leading-relaxed">
                        If an account exists for{' '}
                        <strong className="font-subheading text-[#391725]">
                          {resetSentTo}
                        </strong>
                        , we&rsquo;ve sent password reset instructions. Check your inbox
                        and spam folder.
                      </p>
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="w-full min-h-[46px] noor-cta-primary rounded-xl px-5 py-3 text-xs uppercase tracking-[0.1em] text-white cursor-pointer"
                      >
                        Return to Sign In
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleForgotSubmit} className="space-y-4">
                      <div>
                        <h2 className="heading-extrabold text-2xl sm:text-3xl text-[#391725] mb-1.5">
                          Reset Password
                        </h2>
                        <p className="text-sm text-[#5C3847] leading-relaxed">
                          Enter your account email and we&rsquo;ll send a secure link to
                          reset your password.
                        </p>
                      </div>

                      <div>
                        <label htmlFor="forgot-email" className={fieldLabelCls}>
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="forgot-email"
                            type="email"
                            required
                            maxLength={FIELD_LIMITS.user.emailMax}
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className={fieldInputCls}
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={busy}
                        className="w-full min-h-[48px] noor-cta-primary rounded-xl px-6 py-3 text-xs uppercase tracking-[0.1em] text-white cursor-pointer disabled:opacity-60"
                      >
                        {busy ? 'Sending Reset Link...' : 'Send Password Reset Link'}
                      </button>

                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="w-full py-2 font-subheading text-xs font-bold text-[#5C3847] hover:text-[#E83E75] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Back to Sign In</span>
                      </button>
                    </form>
                  )}
                </motion.div>
              ) : (
                /* LOGIN & SIGNUP MODES */
                <motion.div
                  key={adminMode ? 'admin-login' : mode}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-5"
                >
                  {/* Segmented Login / Sign Up Switcher (Hidden in Admin Portal mode) */}
                  {!adminMode && (
                    <div
                      role="tablist"
                      aria-label="Authentication mode"
                      className="grid grid-cols-2 p-1 rounded-xl bg-[#FCE1E8]/65 border border-[#F5A2BC]/55"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'login'}
                        onClick={() => switchMode('login')}
                        className={`min-h-[40px] rounded-lg font-subheading text-xs font-bold uppercase tracking-[0.08em] transition-all cursor-pointer ${
                          mode === 'login'
                            ? 'bg-white text-[#391725] shadow-[0_6px_16px_-8px_rgba(232,62,117,0.35)]'
                            : 'text-[#5C3847] hover:text-[#391725]'
                        }`}
                      >
                        Sign In
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'signup'}
                        onClick={() => switchMode('signup')}
                        className={`min-h-[40px] rounded-lg font-subheading text-xs font-bold uppercase tracking-[0.08em] transition-all cursor-pointer ${
                          mode === 'signup'
                            ? 'bg-white text-[#391725] shadow-[0_6px_16px_-8px_rgba(232,62,117,0.35)]'
                            : 'text-[#5C3847] hover:text-[#391725]'
                        }`}
                      >
                        Create Account
                      </button>
                    </div>
                  )}

                  <div>
                    <h2 className="heading-extrabold text-2xl sm:text-[30px] text-[#391725] leading-tight">
                      {adminMode
                        ? adminPortalMode === 'unclaimed'
                          ? 'Set Up Admin Login'
                          : 'Admin Studio Sign In'
                        : mode === 'login'
                          ? 'Welcome Back'
                          : 'Join the Atelier'}
                    </h2>
                    <p className="text-sm text-[#5C3847] mt-1 leading-relaxed">
                      {adminMode
                        ? adminPortalMode === 'unclaimed'
                          ? 'Choose your initial admin username and password for this preview server, or set ADMIN_USERNAME and ADMIN_PASSWORD in Settings → Secrets.'
                          : 'Sign in with your server-verified administrator username and password, or use your Google owner account.'
                        : mode === 'login'
                          ? 'Sign in to access services, gallery transformations, and appointment booking.'
                          : 'Create your free account to explore Noor Makeover Studio and book appointments.'}
                    </p>
                  </div>

                  {adminMode ? (
                    <form
                      onSubmit={handleAdminPortalSubmit}
                      className="space-y-4"
                      noValidate
                    >
                      {adminPortalMode === 'unclaimed' && (
                        <div className="rounded-xl border border-[#E9BFA2]/80 bg-[#FFF7F4] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#5C3847]">
                          <strong className="font-subheading font-bold text-[#391725]">
                            One-time first-run setup:
                          </strong>{' '}
                          Your password is salted and hashed on the server and locks once
                          claimed. For permanent deployment credentials, configure{' '}
                          <span className="font-subheading font-bold text-[#391725]">
                            ADMIN_USERNAME
                          </span>{' '}
                          and{' '}
                          <span className="font-subheading font-bold text-[#391725]">
                            ADMIN_PASSWORD
                          </span>{' '}
                          in Secrets.
                        </div>
                      )}

                      <div>
                        <label htmlFor="admin-username" className={fieldLabelCls}>
                          Admin Username
                        </label>
                        <div className="relative">
                          <UserIcon className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="admin-username"
                            type="text"
                            required
                            minLength={3}
                            maxLength={48}
                            autoComplete="username"
                            value={adminUsername}
                            onChange={(e) => setAdminUsername(e.target.value)}
                            placeholder="Enter admin username"
                            className={fieldInputCls}
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="admin-password" className={fieldLabelCls}>
                          {adminPortalMode === 'unclaimed'
                            ? 'Create Admin Password'
                            : 'Admin Password'}
                        </label>
                        <div className="relative">
                          <Lock className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="admin-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={adminPortalMode === 'unclaimed' ? 6 : 1}
                            maxLength={128}
                            autoComplete={
                              adminPortalMode === 'unclaimed'
                                ? 'new-password'
                                : 'current-password'
                            }
                            value={adminPassword}
                            onChange={(e) => setAdminPassword(e.target.value)}
                            placeholder={
                              adminPortalMode === 'unclaimed'
                                ? 'Choose password (min. 6 characters)'
                                : 'Enter admin password'
                            }
                            className={fieldInputPassCls}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#825A6A] hover:text-[#391725] cursor-pointer"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {adminPortalMode === 'unclaimed' && (
                        <div>
                          <label
                            htmlFor="admin-confirm-password"
                            className={fieldLabelCls}
                          >
                            Confirm Admin Password
                          </label>
                          <div className="relative">
                            <Lock className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="admin-confirm-password"
                              type={showConfirmPassword ? 'text' : 'password'}
                              required
                              maxLength={128}
                              autoComplete="new-password"
                              value={adminConfirmPassword}
                              onChange={(e) => setAdminConfirmPassword(e.target.value)}
                              placeholder="Re-enter admin password"
                              className={fieldInputPassCls}
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirmPassword((v) => !v)}
                              aria-label={
                                showConfirmPassword
                                  ? 'Hide confirm password'
                                  : 'Show confirm password'
                              }
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#825A6A] hover:text-[#391725] cursor-pointer"
                            >
                              {showConfirmPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={
                          busy ||
                          googleBusy ||
                          adminPortalMode === 'loading' ||
                          adminPortalMode === 'unavailable'
                        }
                        className="w-full min-h-[48px] noor-cta-primary rounded-xl px-6 py-3.5 text-xs uppercase tracking-[0.11em] text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 mt-1"
                      >
                        <span>
                          {busy
                            ? adminPortalMode === 'unclaimed'
                              ? 'Saving Admin Login...'
                              : 'Verifying...'
                            : adminPortalMode === 'loading'
                              ? 'Checking Portal Status...'
                              : adminPortalMode === 'unclaimed'
                                ? 'Save & Enter Admin Studio'
                                : 'Sign In to Admin Studio'}
                        </span>
                        {!busy && adminPortalMode !== 'loading' && (
                          <ArrowRight className="h-4 w-4" />
                        )}
                      </button>

                      {adminPortalMode === 'unavailable' && (
                        <p className="text-[11px] text-[#825A6A] text-center">
                          Username login endpoint is starting up. Use Google sign-in below
                          or{' '}
                          <button
                            type="button"
                            onClick={() => void refreshAdminPortalStatus()}
                            className="font-subheading font-bold text-[#E83E75] underline cursor-pointer"
                          >
                            retry
                          </button>
                          .
                        </p>
                      )}
                    </form>
                  ) : (
                    <form
                      onSubmit={mode === 'signup' ? handleSignupSubmit : handleLoginSubmit}
                      className="space-y-4"
                      noValidate
                    >
                      {mode === 'signup' && (
                        <div>
                          <label htmlFor="auth-fullname" className={fieldLabelCls}>
                            Full Name
                          </label>
                          <div className="relative">
                            <UserIcon className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="auth-fullname"
                              type="text"
                              required
                              minLength={FIELD_LIMITS.user.fullNameMin}
                              maxLength={FIELD_LIMITS.user.fullNameMax}
                              autoComplete="name"
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              placeholder="Ayesha Khan"
                              className={fieldInputCls}
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label htmlFor="auth-email" className={fieldLabelCls}>
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="auth-email"
                            type="email"
                            required
                            maxLength={FIELD_LIMITS.user.emailMax}
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className={fieldInputCls}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            htmlFor="auth-password"
                            className="font-subheading text-[12px] font-bold tracking-[0.02em] text-[#391725]"
                          >
                            Password
                          </label>
                          {mode === 'login' && (
                            <button
                              type="button"
                              onClick={() => switchMode('forgot')}
                              className="font-subheading text-[11px] font-bold text-[#E83E75] hover:text-[#391725] cursor-pointer transition-colors"
                            >
                              Forgot password?
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <Lock className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="auth-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={mode === 'signup' ? FIELD_LIMITS.user.passwordMin : 1}
                            maxLength={FIELD_LIMITS.user.passwordMax}
                            autoComplete={
                              mode === 'signup' ? 'new-password' : 'current-password'
                            }
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder={
                              mode === 'signup'
                                ? 'Min. 8 characters with a number'
                                : 'Enter your password'
                            }
                            className={fieldInputPassCls}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#825A6A] hover:text-[#391725] cursor-pointer"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>

                        {mode === 'signup' && password.length > 0 && (
                          <div className="mt-2 space-y-1">
                            <div className="grid grid-cols-4 gap-1.5">
                              {[1, 2, 3, 4].map((step) => (
                                <span
                                  key={step}
                                  className={`h-1 rounded-full transition-colors ${
                                    step <= strength.score
                                      ? strength.barClass
                                      : 'bg-[#F5A2BC]/30'
                                  }`}
                                />
                              ))}
                            </div>
                            <p className="text-[11px] text-[#825A6A]">
                              Strength:{' '}
                              <span className="font-subheading font-bold text-[#391725]">
                                {strength.label}
                              </span>{' '}
                              · Use 8+ characters with letters &amp; numbers
                            </p>
                          </div>
                        )}
                      </div>

                      {mode === 'signup' && (
                        <div>
                          <label htmlFor="auth-confirm-password" className={fieldLabelCls}>
                            Confirm Password
                          </label>
                          <div className="relative">
                            <Lock className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="auth-confirm-password"
                              type={showConfirmPassword ? 'text' : 'password'}
                              required
                              maxLength={FIELD_LIMITS.user.passwordMax}
                              autoComplete="new-password"
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              placeholder="Re-enter your password"
                              className={fieldInputPassCls}
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirmPassword((v) => !v)}
                              aria-label={
                                showConfirmPassword
                                  ? 'Hide confirm password'
                                  : 'Show confirm password'
                              }
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#825A6A] hover:text-[#391725] cursor-pointer"
                            >
                              {showConfirmPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={busy || googleBusy}
                        className="w-full min-h-[48px] noor-cta-primary rounded-xl px-6 py-3.5 text-xs uppercase tracking-[0.11em] text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 mt-1"
                      >
                        <span>
                          {busy
                            ? mode === 'signup'
                              ? 'Creating Account...'
                              : 'Signing In...'
                            : mode === 'signup'
                              ? 'Create Account'
                              : 'Sign In'}
                        </span>
                        {!busy && <ArrowRight className="h-4 w-4" />}
                      </button>
                    </form>
                  )}

                  {/* Divider */}
                  <div className="relative flex items-center py-0.5">
                    <div className="flex-1 h-px bg-[#F5A2BC]/45" />
                    <span className="px-3 font-subheading text-[11px] font-bold uppercase tracking-[0.12em] text-[#825A6A]">
                      or
                    </span>
                    <div className="flex-1 h-px bg-[#F5A2BC]/45" />
                  </div>

                  {/* Google OAuth Button */}
                  <button
                    type="button"
                    disabled={busy || googleBusy}
                    onClick={handleGoogleSignIn}
                    className="w-full min-h-[46px] noor-cta-secondary rounded-xl px-5 py-3 text-xs tracking-[0.04em] inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
                  >
                    <GoogleMark />
                    <span>
                      {googleBusy
                        ? 'Connecting to Google...'
                        : adminMode
                          ? 'Admin Sign In with Google'
                          : mode === 'signup'
                            ? 'Sign Up with Google'
                            : 'Continue with Google'}
                    </span>
                  </button>

                  {/* Footer Utilities: Cookie Settings & Admin Portal */}
                  <div className="pt-2.5 border-t border-[#F5A2BC]/35 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-[#825A6A]">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>Protected by Firebase Auth</span>
                      {onOpenCookieSettings && (
                        <>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={onOpenCookieSettings}
                            className="min-h-[36px] inline-flex items-center font-subheading font-semibold text-[#825A6A] hover:text-[#E83E75] underline-offset-4 hover:underline cursor-pointer transition-colors"
                          >
                            Cookie Settings
                          </button>
                        </>
                      )}
                    </div>
                    {!adminMode && (
                      <button
                        type="button"
                        onClick={toggleAdminPortal}
                        className="min-h-[36px] font-subheading font-bold text-[#5C3847] hover:text-[#E83E75] inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-[#E83E75]" />
                        <span>Admin Portal</span>
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
