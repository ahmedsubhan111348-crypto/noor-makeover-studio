import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  Cookie,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ALL_ACCEPTED_COOKIE_PREFERENCES,
  applyConsentToDocument,
  COOKIE_CATEGORIES,
  COOKIE_CONSENT_STORAGE_KEY,
  DEFAULT_COOKIE_PREFERENCES,
  detectGlobalPrivacyControl,
  formatConsentDate,
  readStoredCookieConsent,
  saveCookieConsent,
  type CookieCategoryKey,
  type CookiePreferences,
  type StoredCookieConsent,
} from '../lib/cookieConsent';

interface CookieConsentBannerProps {
  /** Whether the parent explicitly opened the Preferences dialog (e.g. from Footer or AuthGate). */
  preferencesOpen: boolean;
  onOpenPreferences: () => void;
  onClosePreferences: () => void;
  /** Suppresses the floating bottom banner during full-screen overlays like the opening intro. */
  suppressed?: boolean;
  /** Brand name shown inside the consent notice and modal. */
  brandName?: string;
}

const EASE_LUXURY = [0.16, 1, 0.3, 1] as const;

export function CookieConsentBanner({
  preferencesOpen,
  onOpenPreferences,
  onClosePreferences,
  suppressed = false,
  brandName = 'Noor Makeover Studio',
}: CookieConsentBannerProps) {
  const [consent, setConsent] = useState<StoredCookieConsent | null>(() => {
    const initial = readStoredCookieConsent();
    applyConsentToDocument(initial);
    return initial;
  });

  const [draft, setDraft] = useState<CookiePreferences>(() =>
    consent ? { ...consent.preferences } : { ...DEFAULT_COOKIE_PREFERENCES },
  );
  const [expandedCategory, setExpandedCategory] = useState<CookieCategoryKey | null>(null);
  const [liveStatus, setLiveStatus] = useState<string>('');
  const [storageWarning, setStorageWarning] = useState(false);
  const [gpcDetected] = useState<boolean>(() => detectGlobalPrivacyControl());

  const modalCloseBtnRef = useRef<HTMLButtonElement | null>(null);
  const modalTriggerRef = useRef<HTMLElement | null>(null);

  // Sync draft state whenever Preferences modal opens
  useEffect(() => {
    if (preferencesOpen) {
      modalTriggerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setDraft(consent ? { ...consent.preferences } : { ...DEFAULT_COOKIE_PREFERENCES });
      setExpandedCategory(null);
    } else if (modalTriggerRef.current) {
      modalTriggerRef.current.focus();
      modalTriggerRef.current = null;
    }
  }, [preferencesOpen, consent]);

  // Cross-tab synchronization when cookie preferences change in another browser tab
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== COOKIE_CONSENT_STORAGE_KEY) return;
      const latest = readStoredCookieConsent();
      setConsent(latest);
      applyConsentToDocument(latest);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Modal Escape key handling, scroll lock, and initial focus
  useEffect(() => {
    if (!preferencesOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      modalCloseBtnRef.current?.focus();
    }, 40);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClosePreferences();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [preferencesOpen, onClosePreferences]);

  const commitPreferences = useCallback(
    (
      next: Omit<CookiePreferences, 'necessary'>,
      source: 'accept_all' | 'reject_non_essential' | 'custom',
      announcement: string,
    ) => {
      const { record, persisted } = saveCookieConsent(next, source);
      setConsent(record);
      setDraft({ ...record.preferences });
      setStorageWarning(!persisted);
      setLiveStatus(announcement);
      onClosePreferences();
    },
    [onClosePreferences],
  );

  const handleAcceptAll = useCallback(() => {
    commitPreferences(
      {
        functional: ALL_ACCEPTED_COOKIE_PREFERENCES.functional,
        analytics: ALL_ACCEPTED_COOKIE_PREFERENCES.analytics,
        marketing: ALL_ACCEPTED_COOKIE_PREFERENCES.marketing,
      },
      'accept_all',
      'All cookies accepted and saved.',
    );
  }, [commitPreferences]);

  const handleRejectOptional = useCallback(() => {
    commitPreferences(
      {
        functional: false,
        analytics: false,
        marketing: false,
      },
      'reject_non_essential',
      'Optional cookies declined. Only strictly necessary cookies remain active.',
    );
  }, [commitPreferences]);

  const handleSaveCustom = useCallback(() => {
    const allEnabled = draft.functional && draft.analytics && draft.marketing;
    const allDisabled = !draft.functional && !draft.analytics && !draft.marketing;
    const source = allEnabled
      ? 'accept_all'
      : allDisabled
        ? 'reject_non_essential'
        : 'custom';
    commitPreferences(
      {
        functional: draft.functional,
        analytics: draft.analytics,
        marketing: draft.marketing,
      },
      source,
      'Your custom cookie preferences have been saved.',
    );
  }, [draft, commitPreferences]);

  const toggleDraftCategory = useCallback((key: Exclude<CookieCategoryKey, 'necessary'>) => {
    setDraft((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }, []);

  const showBanner = !consent && !preferencesOpen && !suppressed;
  const enabledOptionalCount = [
    draft.functional,
    draft.analytics,
    draft.marketing,
  ].filter(Boolean).length;

  return (
    <>
      {/* Accessible screen-reader announcement for preference updates */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveStatus}
      </div>

      {/* Floating Bottom Glassmorphic GDPR Cookie Banner */}
      <AnimatePresence>
        {showBanner && (
          <motion.aside
            key="noor-cookie-banner"
            role="region"
            aria-label="Cookie consent notice"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.34, ease: EASE_LUXURY }}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-[65] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-5"
          >
            <div className="pointer-events-auto relative mx-auto max-w-[1180px] overflow-hidden rounded-2xl border border-[#F5A2BC]/55 bg-gradient-to-br from-white/94 via-[#FFF7F4]/90 to-[#FCE1E8]/82 backdrop-blur-2xl shadow-[0_24px_60px_-18px_rgba(57,23,37,0.26),0_8px_24px_-10px_rgba(232,62,117,0.16),inset_0_1px_0_rgba(255,255,255,0.96)]">
              {/* Subtle luminous pink-champagne specular edge */}
              <div
                aria-hidden="true"
                className="noor-gradient-line h-[1.5px] w-full opacity-80"
              />

              <div className="px-3.5 py-3 sm:px-6 sm:py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 lg:gap-6">
                {/* Copy + Squircle Glass Icon */}
                <div className="flex items-start gap-3 sm:gap-3.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="noor-icon-squircle hidden sm:inline-flex h-10 w-10 shrink-0 items-center justify-center text-[#E83E75] mt-0.5"
                  >
                    <Cookie className="h-[18px] w-[18px]" />
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <h2 className="font-display text-[14.5px] sm:text-base font-bold tracking-[-0.018em] text-[#391725]">
                        Your privacy, your choice
                      </h2>
                      <span className="text-[11px] font-subheading font-semibold text-[#825A6A]">
                        GDPR · {brandName}
                      </span>
                    </div>
                    <p className="mt-0.5 sm:mt-1 text-[12px] sm:text-[13px] leading-[1.45] sm:leading-[1.52] text-[#5C3847] max-w-[66ch]">
                      Essential cookies keep your session secure; optional cookies improve studio
                      services and seasonal offers. Accept all, decline optional, or customize anytime.
                    </p>
                  </div>
                </div>

                {/* Equal-access GDPR Action Controls */}
                <div className="grid grid-cols-2 sm:flex sm:flex-nowrap items-center gap-2 sm:gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleAcceptAll}
                    className="col-span-2 sm:col-span-1 sm:order-3 noor-cta-primary inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-4 sm:px-5 py-2 text-xs text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    <span>Accept All Cookies</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRejectOptional}
                    className="sm:order-2 noor-cta-secondary inline-flex min-h-[40px] sm:min-h-[42px] items-center justify-center rounded-xl px-3 sm:px-4 py-2 text-xs text-[#391725] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Reject Optional
                  </button>

                  <button
                    type="button"
                    onClick={onOpenPreferences}
                    className="sm:order-1 inline-flex min-h-[40px] sm:min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3 sm:px-3.5 py-2 font-subheading text-xs font-bold text-[#5C3847] hover:text-[#391725] bg-white/55 sm:bg-transparent border border-[#F5A2BC]/40 sm:border-transparent hover:bg-white/65 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[#E83E75]" />
                    <span>Customize</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Granular GDPR Cookie Preferences Modal */}
      <AnimatePresence>
        {preferencesOpen && (
          <motion.div
            key="noor-cookie-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                onClosePreferences();
              }
            }}
            className="fixed inset-0 z-[88] flex items-end sm:items-center justify-center bg-[#391725]/32 backdrop-blur-md p-0 sm:p-6 overflow-y-auto"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="cookie-prefs-title"
              aria-describedby="cookie-prefs-description"
              initial={{ opacity: 0, y: 24, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.985 }}
              transition={{ duration: 0.26, ease: EASE_LUXURY }}
              className="relative w-full max-w-[640px] max-h-[92dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-[#F5A2BC]/55 bg-gradient-to-b from-white/96 via-[#FFF7F4]/95 to-[#FCE1E8]/80 backdrop-blur-2xl shadow-[0_32px_80px_-20px_rgba(57,23,37,0.34),inset_0_1px_0_rgba(255,255,255,0.98)]"
            >
              <div
                aria-hidden="true"
                className="noor-gradient-line h-[1.5px] w-full shrink-0 opacity-85"
              />
              <div
                aria-hidden="true"
                className="sm:hidden mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#E9BFA2]/85 shrink-0"
              />

              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-4 sm:px-7 sm:pt-6 border-b border-[#E9BFA2]/50 shrink-0">
                <div className="flex items-start gap-3.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="noor-icon-squircle-accent h-10 w-10 shrink-0 inline-flex items-center justify-center text-white"
                  >
                    <ShieldCheck className="h-[18px] w-[18px]" />
                  </span>
                  <div className="min-w-0">
                    <h2
                      id="cookie-prefs-title"
                      className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#391725]"
                    >
                      Cookie Preferences
                    </h2>
                    <p
                      id="cookie-prefs-description"
                      className="mt-1 text-[13px] leading-[1.55] text-[#5C3847]"
                    >
                      Choose which optional cookies {brandName} may store in your browser.
                      Optional categories stay off until you enable them.
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#825A6A] tabular-nums">
                      <span>{enabledOptionalCount} of 3 optional enabled</span>
                      {consent && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Updated {formatConsentDate(consent.updatedAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span>Renews {formatConsentDate(consent.expiresAt)}</span>
                        </>
                      )}
                      {gpcDetected && !consent && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#391725] font-medium">
                            Browser privacy signal honored
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  ref={modalCloseBtnRef}
                  type="button"
                  onClick={onClosePreferences}
                  aria-label="Close cookie preferences"
                  className="noor-icon-squircle h-9 w-9 shrink-0 inline-flex items-center justify-center text-[#5C3847] hover:text-[#391725] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Category List (separated by subtle hairlines, no nested boxes) */}
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-2 sm:px-7 divide-y divide-[#E9BFA2]/45">
                {storageWarning && (
                  <p className="py-3 text-xs text-[#825A6A]">
                    Your browser restricted persistent local storage; your choice will remain
                    active for this session.
                  </p>
                )}

                {COOKIE_CATEGORIES.map((category) => {
                  const isEnabled = category.required ? true : draft[category.key];
                  const isExpanded = expandedCategory === category.key;

                  return (
                    <div key={category.key} className="py-4 sm:py-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <h3 className="font-subheading text-[15px] font-bold text-[#391725]">
                              {category.title}
                            </h3>
                            <span className="text-xs text-[#825A6A]">
                              {category.required ? 'Always active' : category.retention}
                            </span>
                          </div>
                          <p className="mt-1 text-[13px] leading-[1.6] text-[#5C3847]">
                            {category.summary}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedCategory(isExpanded ? null : category.key)
                            }
                            aria-expanded={isExpanded}
                            className="mt-2 inline-flex items-center gap-1 text-xs font-subheading font-semibold text-[#825A6A] hover:text-[#E83E75] transition-colors cursor-pointer"
                          >
                            <span>{isExpanded ? 'Hide storage details' : 'View storage details'}</span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        </div>

                        {/* Toggle Control */}
                        <div className="pt-0.5 shrink-0">
                          {category.required ? (
                            <span
                              title="Strictly necessary cookies cannot be turned off"
                              className="inline-flex h-7 items-center gap-1.5 text-xs font-subheading font-bold text-[#E83E75]"
                            >
                              <Lock className="h-3.5 w-3.5" />
                              <span>Required</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isEnabled}
                              aria-label={`${isEnabled ? 'Disable' : 'Enable'} ${category.title} cookies`}
                              onClick={() =>
                                toggleDraftCategory(
                                  category.key as Exclude<CookieCategoryKey, 'necessary'>,
                                )
                              }
                              className={`relative inline-flex h-7 w-12 items-center rounded-full border transition-colors duration-200 cursor-pointer ${
                                isEnabled
                                  ? 'border-[#E83E75] bg-gradient-to-r from-[#E83E75] to-[#F16B55]'
                                  : 'border-[#E9BFA2] bg-white/85 hover:border-[#F5A2BC]'
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className={`inline-block h-5 w-5 rounded-full bg-white shadow-[0_2px_6px_rgba(57,23,37,0.22)] transition-transform duration-200 ${
                                  isEnabled ? 'translate-x-[23px]' : 'translate-x-[3px]'
                                }`}
                              />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Expandable Transparent Cookie Details */}
                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2, ease: EASE_LUXURY }}
                            className="overflow-hidden"
                          >
                            <dl className="mt-3 pt-3 border-t border-[#F5A2BC]/30 space-y-2.5 text-xs">
                              {category.items.map((item) => (
                                <div
                                  key={item.name}
                                  className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-4"
                                >
                                  <div className="min-w-0">
                                    <dt className="font-subheading font-bold text-[#391725]">
                                      {item.name}
                                    </dt>
                                    <dd className="text-[#5C3847] leading-[1.5]">
                                      {item.purpose}
                                    </dd>
                                  </div>
                                  <dd className="text-[#825A6A] whitespace-nowrap shrink-0 tabular-nums">
                                    {item.duration}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>

              {/* Sticky Footer Actions */}
              <div className="px-4 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-7 sm:py-4 border-t border-[#E9BFA2]/50 bg-white/75 backdrop-blur-md flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleRejectOptional}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-xl px-4 py-2 font-subheading text-xs font-bold text-[#5C3847] hover:text-[#391725] hover:bg-white/80 border border-transparent hover:border-[#E9BFA2]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Reject Optional
                </button>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleSaveCustom}
                    className="noor-cta-secondary inline-flex min-h-[42px] items-center justify-center rounded-xl px-4 py-2 text-xs text-[#391725] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Save Preferences
                  </button>
                  <button
                    type="button"
                    onClick={handleAcceptAll}
                    className="noor-cta-primary inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-5 py-2 text-xs text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    <span>Accept All Cookies</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
