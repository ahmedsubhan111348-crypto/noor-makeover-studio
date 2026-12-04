export const COOKIE_CONSENT_STORAGE_KEY = 'noor_cookie_consent_v1';
export const COOKIE_CONSENT_VERSION = 1;
export const COOKIE_CONSENT_TTL_DAYS = 180;
export const COOKIE_CONSENT_EVENT = 'noor:cookie-consent-changed';

export type CookieCategoryKey = 'necessary' | 'functional' | 'analytics' | 'marketing';

export type CookieConsentSource = 'accept_all' | 'reject_non_essential' | 'custom';

export interface CookiePreferences {
  necessary: true;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
}

export interface StoredCookieConsent {
  version: number;
  preferences: CookiePreferences;
  source: CookieConsentSource;
  updatedAt: string;
  expiresAt: string;
}

export interface CookieCategoryMeta {
  key: CookieCategoryKey;
  title: string;
  summary: string;
  retention: string;
  required: boolean;
  items: {
    name: string;
    purpose: string;
    duration: string;
  }[];
}

export const DEFAULT_COOKIE_PREFERENCES: CookiePreferences = {
  necessary: true,
  functional: false,
  analytics: false,
  marketing: false,
};

export const ALL_ACCEPTED_COOKIE_PREFERENCES: CookiePreferences = {
  necessary: true,
  functional: true,
  analytics: true,
  marketing: true,
};

export const COOKIE_CATEGORIES: CookieCategoryMeta[] = [
  {
    key: 'necessary',
    title: 'Strictly Necessary',
    summary:
      'Required for secure sign-in, session protection, route security, and remembering your privacy choice.',
    retention: 'Session – 180 days',
    required: true,
    items: [
      {
        name: 'noor_cookie_consent_v1',
        purpose: 'Stores your GDPR cookie consent preferences locally on this device.',
        duration: '180 days',
      },
      {
        name: 'Firebase Auth Session',
        purpose: 'Maintains your verified account login state and protects studio routes.',
        duration: 'Until sign-out',
      },
    ],
  },
  {
    key: 'functional',
    title: 'Functional & Experience',
    summary:
      'Remembers display comfort choices such as whether you have already seen the opening studio sequence.',
    retention: 'Session – 180 days',
    required: false,
    items: [
      {
        name: 'noor_intro_seen_v1',
        purpose: 'Prevents replaying the full-screen opening animation on every refresh.',
        duration: 'Browser session',
      },
      {
        name: 'Interface Preferences',
        purpose: 'Retains selected service menu views and booking convenience details.',
        duration: '180 days',
      },
    ],
  },
  {
    key: 'analytics',
    title: 'Analytics & Insights',
    summary:
      'Helps us understand which salon services and gallery looks visitors explore most so we can refine the studio.',
    retention: 'Up to 180 days',
    required: false,
    items: [
      {
        name: 'Aggregated Service Insights',
        purpose: 'Measures anonymized page and menu engagement without selling personal data.',
        duration: '180 days',
      },
    ],
  },
  {
    key: 'marketing',
    title: 'Marketing & Bridal Offers',
    summary:
      'Allows tailored seasonal bridal package notices and optional studio campaign links.',
    retention: 'Up to 90 days',
    required: false,
    items: [
      {
        name: 'Campaign Preferences',
        purpose: 'Remembers whether to highlight seasonal mehndi, nikah, or walima offers.',
        duration: '90 days',
      },
    ],
  },
];

function isValidConsentRecord(value: unknown): value is StoredCookieConsent {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<StoredCookieConsent>;
  if (candidate.version !== COOKIE_CONSENT_VERSION) return false;
  if (
    candidate.source !== 'accept_all' &&
    candidate.source !== 'reject_non_essential' &&
    candidate.source !== 'custom'
  ) {
    return false;
  }
  if (typeof candidate.updatedAt !== 'string' || typeof candidate.expiresAt !== 'string') {
    return false;
  }
  const expiresMs = Date.parse(candidate.expiresAt);
  if (!Number.isFinite(expiresMs) || expiresMs <= Date.now()) {
    return false;
  }
  const prefs = candidate.preferences as Partial<CookiePreferences> | undefined;
  if (!prefs || typeof prefs !== 'object') return false;
  return (
    prefs.necessary === true &&
    typeof prefs.functional === 'boolean' &&
    typeof prefs.analytics === 'boolean' &&
    typeof prefs.marketing === 'boolean'
  );
}

export function detectGlobalPrivacyControl(): boolean {
  if (typeof navigator === 'undefined') return false;
  const navWithGpc = navigator as Navigator & { globalPrivacyControl?: boolean };
  return navWithGpc.globalPrivacyControl === true || navigator.doNotTrack === '1';
}

export function applyConsentToDocument(consent: StoredCookieConsent | null): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (!consent) {
    root.removeAttribute('data-cookie-consent');
    root.dataset.cookieFunctional = 'false';
    root.dataset.cookieAnalytics = 'false';
    root.dataset.cookieMarketing = 'false';
    return;
  }
  root.dataset.cookieConsent = consent.source;
  root.dataset.cookieFunctional = String(consent.preferences.functional);
  root.dataset.cookieAnalytics = String(consent.preferences.analytics);
  root.dataset.cookieMarketing = String(consent.preferences.marketing);
}

export function readStoredCookieConsent(): StoredCookieConsent | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidConsentRecord(parsed)) {
      window.localStorage.removeItem(COOKIE_CONSENT_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveCookieConsent(
  preferences: Omit<CookiePreferences, 'necessary'>,
  source: CookieConsentSource,
): { record: StoredCookieConsent; persisted: boolean } {
  const now = new Date();
  const expires = new Date(now.getTime() + COOKIE_CONSENT_TTL_DAYS * 24 * 60 * 60 * 1000);

  const record: StoredCookieConsent = {
    version: COOKIE_CONSENT_VERSION,
    preferences: {
      necessary: true,
      functional: Boolean(preferences.functional),
      analytics: Boolean(preferences.analytics),
      marketing: Boolean(preferences.marketing),
    },
    source,
    updatedAt: now.toISOString(),
    expiresAt: expires.toISOString(),
  };

  let persisted = false;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(record));
      persisted = true;
    } catch {
      persisted = false;
    }
    applyConsentToDocument(record);
    window.dispatchEvent(
      new CustomEvent<StoredCookieConsent>(COOKIE_CONSENT_EVENT, { detail: record }),
    );
  }

  return { record, persisted };
}

export function clearStoredCookieConsent(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(COOKIE_CONSENT_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors in restricted browser modes
  }
  applyConsentToDocument(null);
  window.dispatchEvent(new CustomEvent<null>(COOKIE_CONSENT_EVENT, { detail: null }));
}

export function formatConsentDate(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ms));
}
