/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Lock } from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { AccountModal } from './components/AccountModal';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthGate } from './components/AuthGate';
import { BookingModal } from './components/BookingModal';
import { CinematicIntro } from './components/CinematicIntro';
import { ContactSection } from './components/ContactSection';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { Footer } from './components/Footer';
import { GallerySection } from './components/GallerySection';
import { HeroSection } from './components/HeroSection';
import { LuxuryCursor } from './components/LuxuryCursor';
import { Navbar } from './components/Navbar';
import { ServicesSection } from './components/ServicesSection';
import { TestimonialsSection } from './components/TestimonialsSection';
import { WhatsAppBookingSection } from './components/WhatsAppBookingSection';
import { SalonProvider, useSalon } from './context/SalonContext';

const INTRO_SESSION_KEY = 'noor_intro_seen_v1';

function SalonAppShell() {
  const { authReady, isAuthenticated, isAdmin, logout, settings, dataNotice } = useSalon();

  const [adminIntent, setAdminIntent] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.hash === '#admin',
  );
  const [viewMode, setViewMode] = useState<'site' | 'admin'>('site');
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (window.location.hash === '#admin') return false;
    try {
      return window.sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingService, setBookingService] = useState<string | undefined>(undefined);
  const [accountOpen, setAccountOpen] = useState(false);
  const [cookiePrefsOpen, setCookiePrefsOpen] = useState(false);
  const prevAuthenticatedRef = useRef<boolean>(false);

  // Mandatory route & history protection across hashchange and browser Back/Forward
  useEffect(() => {
    if (!authReady) return;

    const enforceRouteAccess = () => {
      const currentHash = window.location.hash;
      const basePath = `${window.location.pathname}${window.location.search}`;

      if (!isAuthenticated) {
        setViewMode('site');
        setBookingOpen(false);
        setAccountOpen(false);

        if (currentHash === '#admin') {
          setAdminIntent(true);
          return;
        }

        if (currentHash !== '#login') {
          window.history.replaceState({ authGate: true }, '', `${basePath}#login`);
        }
        return;
      }

      // Authenticated route handling
      if (currentHash === '#admin') {
        setViewMode('admin');
        setShowIntro(false);
      } else if (currentHash === '#login') {
        window.history.replaceState(null, '', `${window.location.pathname}#home`);
        setViewMode('site');
      } else {
        setViewMode('site');
      }
    };

    // Handle transition from unauthenticated -> authenticated
    if (isAuthenticated && !prevAuthenticatedRef.current) {
      if (adminIntent || window.location.hash === '#admin') {
        if (window.location.hash !== '#admin') {
          window.history.replaceState(null, '', `${window.location.pathname}#admin`);
        }
        setViewMode('admin');
        setShowIntro(false);
      } else {
        if (window.location.hash === '#login' || !window.location.hash) {
          window.history.replaceState(null, '', `${window.location.pathname}#home`);
        }
        setViewMode('site');
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else if (!isAuthenticated && prevAuthenticatedRef.current) {
      // Transitioned from authenticated -> unauthenticated (logout or expired session)
      setViewMode('site');
      setBookingOpen(false);
      setAccountOpen(false);
      setAdminIntent(false);
      const loginUrl = `${window.location.pathname}${window.location.search}#login`;
      window.history.replaceState({ authGate: true }, '', loginUrl);
      window.history.pushState({ authGate: true }, '', loginUrl);
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else {
      enforceRouteAccess();
    }

    prevAuthenticatedRef.current = isAuthenticated;

    window.addEventListener('hashchange', enforceRouteAccess);
    window.addEventListener('popstate', enforceRouteAccess);
    return () => {
      window.removeEventListener('hashchange', enforceRouteAccess);
      window.removeEventListener('popstate', enforceRouteAccess);
    };
  }, [authReady, isAuthenticated, adminIntent, isAdmin]);

  // Dynamic canonical URL + live page title for SEO
  useEffect(() => {
    const brand = settings.brandName || 'Noor Makeover Studio';
    if (!isAuthenticated) {
      document.title = adminIntent ? `Admin Sign In – ${brand}` : `Sign In – ${brand}`;
    } else if (viewMode === 'admin') {
      document.title = `Admin Studio – ${brand}`;
    } else {
      document.title = `${brand} – Luxury Beauty Salon in Pakistan`;
    }

    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
  }, [settings.brandName, viewMode, isAuthenticated, adminIntent]);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors in strict sandbox mode
    }
  }, []);

  const handleReplayIntro = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setShowIntro(true);
  }, []);

  const handleOpenBooking = useCallback(
    (serviceName?: string) => {
      if (!isAuthenticated) return;
      setBookingService(serviceName);
      setBookingOpen(true);
    },
    [isAuthenticated],
  );

  const handleOpenAdmin = useCallback(() => {
    if (!isAuthenticated) return;
    setAccountOpen(false);
    setBookingOpen(false);
    window.location.hash = 'admin';
    setViewMode('admin');
    setShowIntro(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [isAuthenticated]);

  const handleBackToSite = useCallback(() => {
    setAdminIntent(false);
    window.history.replaceState(null, '', `${window.location.pathname}#home`);
    setViewMode('site');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleAdminModeChange = useCallback((nextAdminMode: boolean) => {
    setAdminIntent(nextAdminMode);
    const nextHash = nextAdminMode ? '#admin' : '#login';
    window.history.replaceState(
      { authGate: true },
      '',
      `${window.location.pathname}${window.location.search}${nextHash}`,
    );
  }, []);

  const handleLogout = useCallback(async () => {
    setBookingOpen(false);
    setAccountOpen(false);
    setViewMode('site');
    setAdminIntent(false);
    await logout('You have been signed out securely.');
    const loginUrl = `${window.location.pathname}#login`;
    window.history.replaceState({ authGate: true }, '', loginUrl);
    window.history.pushState({ authGate: true }, '', loginUrl);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [logout]);

  // 1. Hold rendering completely while verifying Firebase session token
  if (!authReady) {
    return (
      <div className="min-h-[100dvh] bg-[#FFF7F4] text-[#391725] flex flex-col items-center justify-center p-6 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 h-[420px] w-[420px] rounded-full blur-[120px] opacity-60"
          style={{
            background:
              'radial-gradient(circle, #F5A2BC 0%, #FCE1E8 55%, rgba(233,191,162,0.5) 100%)',
          }}
        />
        <div className="relative z-10 flex flex-col items-center text-center">
          <span className="noor-icon-squircle-accent h-14 w-14 inline-flex items-center justify-center text-white mb-5">
            <Lock className="h-6 w-6 animate-pulse" />
          </span>
          <p className="font-display text-2xl sm:text-3xl font-bold text-[#391725] tracking-[-0.015em]">
            Noor Makeover Studio
          </p>
          <p className="font-subheading text-xs font-bold tracking-[0.18em] uppercase text-[#E83E75] mt-2">
            Verifying your session…
          </p>
        </div>
      </div>
    );
  }

  const cookieBanner = (
    <CookieConsentBanner
      preferencesOpen={cookiePrefsOpen}
      onOpenPreferences={() => setCookiePrefsOpen(true)}
      onClosePreferences={() => setCookiePrefsOpen(false)}
      suppressed={isAuthenticated && viewMode === 'site' && showIntro}
      brandName={settings.brandName || 'Noor Makeover Studio'}
    />
  );

  // 2. Mandatory Authentication Gate — zero main website DOM rendered before verified login
  if (!isAuthenticated) {
    return (
      <>
        <LuxuryCursor />
        <AuthGate
          initialAdminMode={adminIntent}
          onAdminModeChange={handleAdminModeChange}
          onOpenCookieSettings={() => setCookiePrefsOpen(true)}
        />
        {cookieBanner}
      </>
    );
  }

  // 3. Dedicated Admin Studio (independently guarded by Firestore RBAC + AdminDashboard gate)
  if (viewMode === 'admin') {
    return (
      <>
        <AdminDashboard onBackToSite={handleBackToSite} />
        {cookieBanner}
      </>
    );
  }

  // 4. Full Main Website (accessible ONLY to authenticated, email-verified accounts)
  return (
    <div className="min-h-[100dvh] bg-[#FFF7F4] text-[#391725] relative overflow-x-clip">
      <LuxuryCursor />
      <CinematicIntro visible={showIntro} onComplete={handleIntroComplete} />

      <Navbar
        onOpenBooking={handleOpenBooking}
        onOpenAdmin={handleOpenAdmin}
        onOpenAccount={() => setAccountOpen(true)}
        onLogout={handleLogout}
      />

      {dataNotice && (
        <div
          role="status"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-40 max-w-xl w-[92%] bg-white/95 border border-[#F5A2BC] rounded-lg px-4 py-2.5 text-xs font-subheading text-[#391725] text-center backdrop-blur-md shadow-[0_14px_34px_-16px_rgba(57,23,37,0.18)]"
        >
          {dataNotice}
        </div>
      )}

      <main>
        <HeroSection onOpenBooking={handleOpenBooking} />
        <ServicesSection onOpenBooking={handleOpenBooking} />
        <GallerySection />
        <AboutSection onOpenBooking={handleOpenBooking} />
        <TestimonialsSection />
        <WhatsAppBookingSection />
        <ContactSection
          onOpenBooking={handleOpenBooking}
          onOpenAdmin={handleOpenAdmin}
        />
      </main>

      <Footer
        onOpenAdmin={handleOpenAdmin}
        onReplayIntro={handleReplayIntro}
        onOpenCookieSettings={() => setCookiePrefsOpen(true)}
      />

      <FloatingWhatsApp />

      <BookingModal
        open={bookingOpen}
        initialService={bookingService}
        onClose={() => setBookingOpen(false)}
      />

      <AccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        onOpenAdmin={handleOpenAdmin}
        onLogout={handleLogout}
      />

      {cookieBanner}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <SalonProvider>
          <SalonAppShell />
        </SalonProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
