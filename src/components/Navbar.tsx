import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSalon } from '../context/SalonContext';
import { buildGeneralWhatsAppUrl } from '../lib/whatsapp';

interface NavbarProps {
  onOpenBooking: (serviceName?: string) => void;
  onOpenAdmin: () => void;
  onOpenAccount: () => void;
  onLogout: () => Promise<void>;
}

const NAV_LINKS = [
  { label: 'Services', href: '#services' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'About', href: '#about' },
  { label: 'Reviews', href: '#testimonials' },
  { label: 'Contact', href: '#contact' },
];

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.split('@')[0] || 'N';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function Navbar({
  onOpenBooking,
  onOpenAdmin,
  onOpenAccount,
  onLogout,
}: NavbarProps) {
  const { settings, user, userProfile, isAdmin, adminPortalUser } = useSalon();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [activeHash, setActiveHash] = useState('#home');
  const [signingOut, setSigningOut] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  const displayName =
    userProfile?.fullName?.trim() ||
    user?.displayName?.trim() ||
    adminPortalUser ||
    user?.email?.split('@')[0] ||
    'Member';
  const email = user?.email || userProfile?.email || (adminPortalUser ? `@${adminPortalUser}` : '');
  const initials = getInitials(displayName, email);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 24);
      const sections = ['contact', 'testimonials', 'about', 'gallery', 'services'];
      const pos = window.scrollY + 180;
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= pos) {
          setActiveHash(`#${id}`);
          return;
        }
      }
      setActiveHash('#home');
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  // Close desktop account dropdown on outside click or Escape
  useEffect(() => {
    if (!accountMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountMenuOpen(false);
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [accountMenuOpen]);

  const handleNavClick = (href: string) => {
    setMenuOpen(false);
    setAccountMenuOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const triggerLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setAccountMenuOpen(false);
    setMenuOpen(false);
    try {
      await onLogout();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 pt-[env(safe-area-inset-top)] transition-all duration-300 ${
          scrolled
            ? 'bg-[#FFF7F4]/92 backdrop-blur-xl border-b border-[#F5A2BC]/40 pb-2.5 pt-[calc(0.625rem+env(safe-area-inset-top))] sm:py-3 shadow-[0_10px_30px_-20px_rgba(57,23,37,0.16)]'
            : 'bg-[#FFF7F4]/72 backdrop-blur-md pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:py-4 lg:py-5 border-b border-transparent'
        }`}
      >
        <div className="mx-auto max-w-[1320px] px-4 sm:px-8 flex items-center justify-between gap-3 sm:gap-6">
          {/* Zone 1: Single text wordmark */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('#home');
            }}
            className="font-display text-[17px] sm:text-xl font-bold tracking-[-0.01em] text-[#391725] hover:text-[#E83E75] transition-colors whitespace-nowrap truncate min-w-0"
          >
            {settings.brandName || 'Noor Makeover Studio'}
          </a>

          {/* Zone 2: 5 clean single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-8 text-[13px] font-bold tracking-[0.02em] text-[#5C3847]"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                data-active={activeHash === link.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(link.href);
                }}
                className="noor-nav-link hover:text-[#391725] data-[active=true]:text-[#391725] transition-colors whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Primary CTA + User Account Menu (desktop) / Menu Toggle (mobile) */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenBooking()}
              className="hidden lg:inline-flex items-center justify-center noor-cta-primary px-5 py-2.5 text-[13px] tracking-[0.02em] text-white rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              Book Appointment
            </button>

            {/* Desktop Account Dropdown */}
            <div ref={accountMenuRef} className="relative hidden lg:block">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                aria-label="Open account menu"
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                className="inline-flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-xl border border-[#F5A2BC]/55 bg-white/80 hover:bg-white hover:border-[#E83E75]/60 text-[#391725] transition-all cursor-pointer shadow-[0_8px_20px_-14px_rgba(57,23,37,0.2)]"
              >
                <span className="noor-icon-squircle-accent h-8 w-8 inline-flex items-center justify-center font-subheading text-[11px] font-bold text-white tracking-wider">
                  {initials}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#825A6A] transition-transform duration-200 ${
                    accountMenuOpen ? 'rotate-180 text-[#E83E75]' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {accountMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    role="menu"
                    aria-label="Account menu"
                    className="absolute right-0 mt-2.5 w-64 noor-glass rounded-xl p-2 shadow-[0_26px_60px_-20px_rgba(57,23,37,0.28)] border border-[#F5A2BC]/70 bg-[#FFF7F4]/98 backdrop-blur-2xl"
                  >
                    <div className="px-3 py-2.5 border-b border-[#F5A2BC]/40 mb-1.5">
                      <p className="font-subheading text-[11px] font-bold tracking-[0.14em] uppercase text-[#E83E75]">
                        {isAdmin ? 'Studio Administrator' : 'Salon Member'}
                      </p>
                      <p className="font-subheading text-sm font-bold text-[#391725] truncate mt-0.5">
                        {displayName}
                      </p>
                      {email && (
                        <p className="text-xs text-[#825A6A] truncate">{email}</p>
                      )}
                    </div>

                    {user && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          onOpenAccount();
                        }}
                        className="w-full px-3 py-2.5 rounded-lg text-left font-subheading text-xs font-bold text-[#391725] hover:bg-[#FCE1E8]/75 hover:text-[#E83E75] inline-flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <span className="noor-icon-squircle h-7 w-7 inline-flex items-center justify-center text-[#E83E75] shrink-0">
                          <UserIcon className="h-3.5 w-3.5" />
                        </span>
                        <span>Profile &amp; Settings</span>
                      </button>
                    )}

                    {isAdmin && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          onOpenAdmin();
                        }}
                        className="w-full px-3 py-2.5 rounded-lg text-left font-subheading text-xs font-bold text-[#391725] hover:bg-[#FCE1E8]/75 hover:text-[#E83E75] inline-flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <span className="noor-icon-squircle h-7 w-7 inline-flex items-center justify-center text-[#F16B55] shrink-0">
                          <Lock className="h-3.5 w-3.5" />
                        </span>
                        <span>Admin Studio</span>
                      </button>
                    )}

                    <div className="my-1.5 border-t border-[#F5A2BC]/35" />

                    <button
                      type="button"
                      role="menuitem"
                      disabled={signingOut}
                      onClick={() => void triggerLogout()}
                      className="w-full px-3 py-2.5 rounded-lg text-left font-subheading text-xs font-bold text-[#825A6A] hover:bg-[#FCE1E8]/85 hover:text-[#9E1C46] inline-flex items-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <span className="noor-icon-squircle h-7 w-7 inline-flex items-center justify-center text-[#9E1C46] shrink-0">
                        <LogOut className="h-3.5 w-3.5" />
                      </span>
                      <span>{signingOut ? 'Signing Out…' : 'Sign Out'}</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              className="lg:hidden noor-icon-squircle inline-flex items-center justify-center h-11 w-11 text-[#391725] cursor-pointer shrink-0"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Screen Light Luxury Navigation Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[45] h-[100dvh] lg:hidden bg-[#FFF7F4]/98 backdrop-blur-2xl flex flex-col justify-between pt-[calc(5.25rem+env(safe-area-inset-top))] pb-[calc(2rem+env(safe-area-inset-bottom))] px-5 overflow-y-auto overflow-x-clip overscroll-contain"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-16 right-[-80px] h-72 w-72 rounded-full blur-[110px] opacity-55"
              style={{
                background: 'radial-gradient(circle, #F5A2BC 0%, #FCE1E8 55%, transparent 100%)',
              }}
            />

            <div className="relative z-10">
              {/* Signed-in Member Summary Card */}
              <div className="noor-glass rounded-xl p-3.5 mb-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="noor-icon-squircle-accent h-10 w-10 inline-flex items-center justify-center font-subheading text-xs font-bold text-white shrink-0">
                    {initials}
                  </span>
                  <div className="min-w-0">
                    <p className="font-subheading text-sm font-bold text-[#391725] truncate">
                      {displayName}
                    </p>
                    <p className="text-xs text-[#825A6A] truncate">{email}</p>
                  </div>
                </div>
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAccount();
                    }}
                    className="min-h-[44px] px-2.5 inline-flex items-center font-subheading text-xs font-bold text-[#E83E75] hover:text-[#391725] shrink-0 cursor-pointer"
                  >
                    Account
                  </button>
                ) : (
                  isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenAdmin();
                      }}
                      className="min-h-[44px] px-2.5 inline-flex items-center font-subheading text-xs font-bold text-[#E83E75] hover:text-[#391725] shrink-0 cursor-pointer"
                    >
                      Admin
                    </button>
                  )
                )}
              </div>

              <nav aria-label="Mobile navigation" className="flex flex-col">
                {NAV_LINKS.map((link, idx) => (
                  <motion.a
                    key={link.href}
                    href={link.href}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.04 * idx, duration: 0.28 }}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(link.href);
                    }}
                    className="min-h-[54px] py-3 sm:py-4 border-b border-[#F5A2BC]/45 font-display text-[26px] sm:text-3xl font-bold text-[#391725] hover:text-[#E83E75] transition-colors flex items-baseline justify-between"
                  >
                    <span>{link.label}</span>
                    <span className="font-subheading text-xs font-bold text-[#E83E75] tabular-nums">
                      0{idx + 1}
                    </span>
                  </motion.a>
                ))}
              </nav>
            </div>

            <div className="relative z-10 mt-8 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenBooking();
                }}
                className="w-full min-h-[48px] noor-cta-primary px-6 py-3.5 text-sm text-white rounded-md cursor-pointer"
              >
                Book Your Appointment
              </button>

              <a
                href={buildGeneralWhatsAppUrl(settings.whatsappLink || settings.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[48px] noor-cta-secondary flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm rounded-md"
              >
                <span className="noor-icon-squircle-accent h-7 w-7 inline-flex items-center justify-center text-white">
                  <MessageCircle className="h-3.5 w-3.5" />
                </span>
                <span>WhatsApp {settings.whatsappNumber}</span>
              </a>

              <div className="mt-1 flex flex-wrap items-center justify-center gap-4 pt-2">
                {user && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAccount();
                    }}
                    className="inline-flex items-center gap-2 py-2 font-subheading text-xs font-bold text-[#5C3847] hover:text-[#391725] transition-colors cursor-pointer"
                  >
                    <span className="noor-icon-squircle h-7 w-7 inline-flex items-center justify-center text-[#E83E75]">
                      <UserIcon className="h-3.5 w-3.5" />
                    </span>
                    <span>Profile &amp; Settings</span>
                  </button>
                )}

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAdmin();
                    }}
                    className="inline-flex items-center gap-2 py-2 font-subheading text-xs font-bold text-[#5C3847] hover:text-[#391725] transition-colors cursor-pointer"
                  >
                    <span className="noor-icon-squircle h-7 w-7 inline-flex items-center justify-center text-[#F16B55]">
                      <Lock className="h-3.5 w-3.5" />
                    </span>
                    <span>Admin Studio</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={signingOut}
                  onClick={() => void triggerLogout()}
                  className="inline-flex items-center gap-2 py-2 font-subheading text-xs font-bold text-[#825A6A] hover:text-[#9E1C46] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <span className="noor-icon-squircle h-7 w-7 inline-flex items-center justify-center text-[#9E1C46]">
                    <LogOut className="h-3.5 w-3.5" />
                  </span>
                  <span>{signingOut ? 'Signing Out…' : 'Sign Out'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
