import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  CalendarHeart,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useSalon } from '../context/SalonContext';
import { buildServiceWhatsAppUrl } from '../lib/whatsapp';
import { FIELD_LIMITS } from '../types';

type AccountTab = 'profile' | 'bookings' | 'security';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  onOpenAdmin: () => void;
  onLogout: () => Promise<void>;
}

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.split('@')[0] || 'N';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function formatDate(ts: unknown): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts) {
    const fn = (ts as { toDate?: () => Date }).toDate;
    if (typeof fn === 'function') {
      return fn.call(ts).toLocaleDateString('en-PK', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
  }
  return 'Recent';
}

export function AccountModal({
  open,
  onClose,
  onOpenAdmin,
  onLogout,
}: AccountModalProps) {
  const {
    user,
    userProfile,
    myInquiries,
    settings,
    isAdmin,
    hasPasswordProvider,
    saveMyProfile,
    changePassword,
    sendPasswordReset,
  } = useSalon();

  const [tab, setTab] = useState<AccountTab>('profile');

  // Profile form state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  // Security / change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPass, setSavingPass] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [securityNotice, setSecurityNotice] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    setFullName(userProfile?.fullName || user.displayName || '');
    setPhone(userProfile?.phone || '');
    setCity(userProfile?.city || '');
    setProfileNotice(null);
    setSecurityNotice(null);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
  }, [open, user, userProfile]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!user) return null;

  const displayName = userProfile?.fullName || user.displayName || 'Salon Member';
  const email = user.email || '';
  const initials = getInitials(displayName, email);
  const whatsappBase = settings.whatsappLink || settings.whatsappNumber;

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileNotice(null);
    setSavingProfile(true);
    try {
      const res = await saveMyProfile({ fullName, phone, city });
      if (res.ok) {
        setProfileNotice({ kind: 'success', text: 'Your account profile has been updated.' });
      } else {
        setProfileNotice({
          kind: 'error',
          text: res.error || 'Could not update profile.',
        });
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setSecurityNotice(null);

    if (!currentPassword) {
      setSecurityNotice({ kind: 'error', text: 'Please enter your current password.' });
      return;
    }
    if (newPassword.length < FIELD_LIMITS.user.passwordMin) {
      setSecurityNotice({
        kind: 'error',
        text: `New password must be at least ${FIELD_LIMITS.user.passwordMin} characters.`,
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setSecurityNotice({ kind: 'error', text: 'New passwords do not match.' });
      return;
    }

    setSavingPass(true);
    try {
      const res = await changePassword(currentPassword, newPassword);
      if (res.ok) {
        setSecurityNotice({ kind: 'success', text: 'Your password has been updated securely.' });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
      } else {
        setSecurityNotice({
          kind: 'error',
          text: res.error || 'Unable to change password.',
        });
      }
    } finally {
      setSavingPass(false);
    }
  };

  const handleSendResetEmail = async () => {
    if (!email) return;
    setSecurityNotice(null);
    setSendingReset(true);
    try {
      const res = await sendPasswordReset(email);
      if (res.ok) {
        setSecurityNotice({
          kind: 'success',
          text: `Password reset email sent to ${email}.`,
        });
      } else {
        setSecurityNotice({
          kind: 'error',
          text: res.error || 'Could not send reset email.',
        });
      }
    } finally {
      setSendingReset(false);
    }
  };

  const handleSignOutClick = async () => {
    setLoggingOut(true);
    try {
      onClose();
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  };

  const inputCls =
    'w-full min-h-[44px] bg-white/95 border border-[#F5A2BC]/65 rounded-xl pl-10 pr-3.5 text-sm text-[#391725] placeholder:text-[#825A6A]/65 focus:border-[#E83E75] focus:ring-2 focus:ring-[#E83E75]/15 focus:outline-none transition-colors';
  const passCls =
    'w-full min-h-[44px] bg-white/95 border border-[#F5A2BC]/65 rounded-xl pl-10 pr-11 text-sm text-[#391725] placeholder:text-[#825A6A]/65 focus:border-[#E83E75] focus:ring-2 focus:ring-[#E83E75]/15 focus:outline-none transition-colors';
  const labelCls = 'block font-subheading text-xs font-bold text-[#391725] mb-1.5';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[85] bg-[#391725]/32 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Account profile and settings"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.985 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl max-h-[92dvh] flex flex-col bg-[#FFF7F4] border border-[#F5A2BC]/75 rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-[0_32px_80px_-24px_rgba(57,23,37,0.34)] sm:my-auto"
          >
            <div className="h-[2px] w-full noor-gradient-line shrink-0" aria-hidden="true" />
            <div
              aria-hidden="true"
              className="sm:hidden mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#E9BFA2]/85 shrink-0"
            />

            {/* Top Account Summary Header */}
            <div className="p-4.5 sm:p-7 bg-gradient-to-br from-[#FCE1E8]/70 via-[#FFF7F4] to-[#FFF7F4] border-b border-[#F5A2BC]/40 shrink-0">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <span className="noor-icon-squircle-accent h-14 w-14 inline-flex items-center justify-center font-display text-lg font-bold text-white shrink-0">
                    {initials}
                  </span>
                  <div className="min-w-0">
                    <h2 className="heading-extrabold text-xl sm:text-2xl text-[#391725] truncate">
                      {displayName}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#5C3847] truncate">{email}</p>
                    <p className="mt-1 inline-flex items-center gap-1.5 font-subheading text-[11px] font-bold uppercase tracking-[0.12em] text-[#E83E75]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#E83E75]" />
                      <span>
                        Verified · {isAdmin ? 'Studio Administrator' : 'Salon Member'}
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close account modal"
                  className="noor-icon-squircle h-11 w-11 sm:h-10 sm:w-10 text-[#391725] hover:text-[#E83E75] inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Navigation Tabs */}
              <div className="mt-4 sm:mt-6 grid grid-cols-3 gap-1 sm:gap-1.5 p-1 rounded-xl bg-white/75 border border-[#F5A2BC]/50">
                {(
                  [
                    { key: 'profile', label: 'Profile', icon: UserIcon },
                    {
                      key: 'bookings',
                      label: `Bookings (${myInquiries.length})`,
                      icon: CalendarHeart,
                    },
                    { key: 'security', label: 'Security', icon: KeyRound },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setTab(item.key)}
                      className={`min-h-[42px] sm:min-h-[38px] px-1.5 sm:px-2 rounded-lg font-subheading text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer ${
                        active
                          ? 'noor-gradient-bg text-white shadow-[0_8px_18px_-10px_rgba(232,62,117,0.55)]'
                          : 'text-[#5C3847] hover:text-[#391725]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 hidden sm:inline" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-7 overflow-y-auto overscroll-contain">
              {tab === 'profile' && (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  {profileNotice && (
                    <p
                      role="status"
                      className={`rounded-xl px-4 py-2.5 text-xs font-medium border ${
                        profileNotice.kind === 'success'
                          ? 'bg-white border-[#E9BFA2] text-[#391725]'
                          : 'bg-[#FCE1E8]/80 border-[#E83E75]/50 text-[#7A1436]'
                      }`}
                    >
                      {profileNotice.text}
                    </p>
                  )}

                  <div>
                    <label htmlFor="acc-name" className={labelCls}>
                      Full Name *
                    </label>
                    <div className="relative">
                      <UserIcon className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="acc-name"
                        type="text"
                        required
                        minLength={FIELD_LIMITS.user.fullNameMin}
                        maxLength={FIELD_LIMITS.user.fullNameMax}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="acc-email" className={labelCls}>
                      Verified Email Address
                    </label>
                    <div className="relative">
                      <Mail className="h-4 w-4 text-[#825A6A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="acc-email"
                        type="email"
                        value={email}
                        readOnly
                        disabled
                        className="w-full min-h-[44px] bg-[#FCE1E8]/35 border border-[#F5A2BC]/45 rounded-xl pl-10 pr-3.5 text-sm text-[#825A6A] cursor-not-allowed"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="acc-phone" className={labelCls}>
                        WhatsApp / Phone (Optional)
                      </label>
                      <div className="relative">
                        <Phone className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="acc-phone"
                          type="tel"
                          maxLength={FIELD_LIMITS.user.phoneMax}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+92 300 0000000"
                          className={`${inputCls} tabular-nums`}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="acc-city" className={labelCls}>
                        City (Optional)
                      </label>
                      <div className="relative">
                        <MapPin className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="acc-city"
                          type="text"
                          maxLength={FIELD_LIMITS.user.cityMax}
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="e.g. Lahore, Karachi"
                          className={inputCls}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenAdmin();
                        }}
                        className="noor-cta-secondary rounded-xl px-4 py-2.5 text-xs inline-flex items-center gap-2 cursor-pointer"
                      >
                        <ShieldCheck className="h-4 w-4 text-[#E83E75]" />
                        <span>Open Admin Studio</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#825A6A]">
                        Saved details auto-fill appointment requests.
                      </span>
                    )}

                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="noor-cta-primary rounded-xl min-h-[44px] px-5 py-2.5 text-xs uppercase tracking-[0.08em] text-white inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" />
                      <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
                    </button>
                  </div>
                </form>
              )}

              {tab === 'bookings' && (
                <div className="space-y-3">
                  {myInquiries.length === 0 ? (
                    <div className="noor-glass-soft rounded-2xl p-8 text-center">
                      <span className="noor-icon-squircle h-11 w-11 mx-auto inline-flex items-center justify-center text-[#E83E75] mb-3">
                        <CalendarHeart className="h-5 w-5" />
                      </span>
                      <p className="font-display text-xl text-[#391725] mb-1">
                        No Inquiries Yet
                      </p>
                      <p className="text-xs text-[#5C3847] leading-relaxed">
                        Appointment requests you submit through the booking form will
                        appear privately here with live status updates.
                      </p>
                    </div>
                  ) : (
                    myInquiries.map((inq) => (
                      <div
                        key={inq.id}
                        className="noor-glass rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-subheading text-[11px] font-bold uppercase tracking-[0.12em] text-[#F16B55]">
                            {inq.status} · {formatDate(inq.createdAt)}
                          </p>
                          <p className="font-display text-lg text-[#391725] mt-0.5">
                            {inq.serviceName}
                          </p>
                          <p className="text-xs text-[#5C3847] tabular-nums mt-0.5">
                            {inq.preferredDate
                              ? `Date: ${inq.preferredDate}`
                              : 'Flexible date'}
                            {inq.preferredTime ? ` · ${inq.preferredTime}` : ''}
                          </p>
                        </div>
                        <a
                          href={buildServiceWhatsAppUrl(inq.serviceName, whatsappBase)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="noor-cta-secondary rounded-xl px-3.5 py-2 text-xs inline-flex items-center justify-center gap-1.5 shrink-0"
                        >
                          <span>WhatsApp</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#E83E75]" />
                        </a>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'security' && (
                <div className="space-y-5">
                  {securityNotice && (
                    <p
                      role="status"
                      className={`rounded-xl px-4 py-2.5 text-xs font-medium border ${
                        securityNotice.kind === 'success'
                          ? 'bg-white border-[#E9BFA2] text-[#391725]'
                          : 'bg-[#FCE1E8]/80 border-[#E83E75]/50 text-[#7A1436]'
                      }`}
                    >
                      {securityNotice.text}
                    </p>
                  )}

                  {hasPasswordProvider ? (
                    <form onSubmit={handleChangePassword} className="space-y-3.5">
                      <p className="font-subheading text-xs font-bold uppercase tracking-[0.12em] text-[#E83E75]">
                        Change Password
                      </p>
                      <div>
                        <label htmlFor="sec-cur" className={labelCls}>
                          Current Password
                        </label>
                        <div className="relative">
                          <Lock className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="sec-cur"
                            type={showCurrent ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            className={passCls}
                          />
                          <button
                            type="button"
                            onClick={() => setShowCurrent((v) => !v)}
                            aria-label="Toggle current password visibility"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center text-[#825A6A] hover:text-[#391725] cursor-pointer"
                          >
                            {showCurrent ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label htmlFor="sec-new" className={labelCls}>
                            New Password
                          </label>
                          <div className="relative">
                            <Lock className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="sec-new"
                              type={showNew ? 'text' : 'password'}
                              required
                              minLength={FIELD_LIMITS.user.passwordMin}
                              autoComplete="new-password"
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              placeholder="Min. 8 characters"
                              className={passCls}
                            />
                            <button
                              type="button"
                              onClick={() => setShowNew((v) => !v)}
                              aria-label="Toggle new password visibility"
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center text-[#825A6A] hover:text-[#391725] cursor-pointer"
                            >
                              {showNew ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label htmlFor="sec-conf" className={labelCls}>
                            Confirm New Password
                          </label>
                          <div className="relative">
                            <Lock className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="sec-conf"
                              type={showConfirm ? 'text' : 'password'}
                              required
                              autoComplete="new-password"
                              value={confirmNewPassword}
                              onChange={(e) => setConfirmNewPassword(e.target.value)}
                              placeholder="Re-enter password"
                              className={passCls}
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirm((v) => !v)}
                              aria-label="Toggle confirm password visibility"
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center text-[#825A6A] hover:text-[#391725] cursor-pointer"
                            >
                              {showConfirm ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <button
                          type="button"
                          disabled={sendingReset}
                          onClick={handleSendResetEmail}
                          className="font-subheading text-xs font-bold text-[#E83E75] hover:text-[#391725] underline underline-offset-4 cursor-pointer disabled:opacity-60"
                        >
                          {sendingReset ? 'Sending...' : 'Email reset link instead'}
                        </button>
                        <button
                          type="submit"
                          disabled={savingPass}
                          className="noor-cta-primary rounded-xl px-5 py-2.5 text-xs uppercase tracking-[0.08em] text-white cursor-pointer disabled:opacity-60"
                        >
                          {savingPass ? 'Updating...' : 'Update Password'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="noor-glass-soft rounded-2xl p-4 space-y-2 text-xs text-[#5C3847]">
                      <p className="font-subheading font-bold text-[#391725]">
                        Signed in with Google Authentication
                      </p>
                      <p className="leading-relaxed">
                        Your account password and two-factor verification are secured
                        directly by Google. You can optionally send a password setup/reset
                        email to add email login.
                      </p>
                      <button
                        type="button"
                        disabled={sendingReset}
                        onClick={handleSendResetEmail}
                        className="mt-1 font-subheading font-bold text-[#E83E75] hover:text-[#391725] underline underline-offset-4 cursor-pointer"
                      >
                        {sendingReset ? 'Sending...' : 'Send password email link'}
                      </button>
                    </div>
                  )}

                  <div className="rounded-2xl bg-[#FCE1E8]/40 border border-[#F5A2BC]/50 p-4 text-xs text-[#5C3847] space-y-1">
                    <p className="font-subheading font-bold text-[#391725]">
                      Active Session &amp; Access Level
                    </p>
                    <p>
                      Role:{' '}
                      <strong className="text-[#391725]">
                        {isAdmin ? 'Verified Administrator' : 'Standard Customer Member'}
                      </strong>{' '}
                      (enforced server-side)
                    </p>
                    {user.metadata.lastSignInTime && (
                      <p className="text-[#825A6A]">
                        Last sign-in: {user.metadata.lastSignInTime}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer with Logout */}
            <div className="px-6 sm:px-7 py-4 border-t border-[#F5A2BC]/40 bg-white/70 flex items-center justify-between gap-4">
              <p className="text-[11px] text-[#825A6A]">
                Signing out locks all studio pages immediately.
              </p>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleSignOutClick}
                className="noor-cta-secondary rounded-xl px-4 py-2 text-xs text-[#E83E75] hover:text-[#391725] inline-flex items-center gap-2 cursor-pointer shrink-0 disabled:opacity-60"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{loggingOut ? 'Signing Out...' : 'Sign Out'}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
