import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onIdTokenChanged,
  reauthenticateWithCredential,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_GALLERY_ITEMS,
  DEFAULT_SALON_SETTINGS,
  DEFAULT_SERVICES,
  DEFAULT_TESTIMONIALS,
  mapLegacyStudioImage,
} from '../data/seedData';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  mapAuthErrorMessage,
} from '../lib/firebase';
import {
  ensureUserProfile,
  updateUserProfile,
  type UserProfileUpdateInput,
} from '../lib/salonService';
import {
  FIELD_LIMITS,
  OperationType,
  type AppointmentInquiry,
  type GalleryItem,
  type SalonSettings,
  type ServiceItem,
  type TestimonialItem,
  type UserProfile,
} from '../types';

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  isProviderDisabled?: boolean;
  isUnauthorizedDomain?: boolean;
  needsVerification?: boolean;
}

export type AdminPortalMode = 'loading' | 'env' | 'claimed' | 'unclaimed' | 'unavailable';

interface AdminPortalSession {
  username: string;
  token: string;
  expiresAt: number;
}

interface SalonContextValue {
  // Catalog data (loaded ONLY for verified authenticated users)
  services: ServiceItem[];
  gallery: GalleryItem[];
  testimonials: TestimonialItem[];
  settings: SalonSettings;
  // User-scoped inquiries & profile
  userProfile: UserProfile | null;
  myInquiries: AppointmentInquiry[];
  // Admin-only full lists (including hidden/inactive items & all inquiries)
  adminServices: ServiceItem[];
  adminGallery: GalleryItem[];
  adminTestimonials: TestimonialItem[];
  inquiries: AppointmentInquiry[];
  // Status
  loadingData: boolean;
  isDatabaseSeeded: boolean;
  dataNotice: string | null;
  // Auth & RBAC
  user: User | null;
  authReady: boolean;
  isAuthenticated: boolean;
  needsEmailVerification: boolean;
  isAdmin: boolean;
  isFirebaseAdmin: boolean;
  isBootstrapAdmin: boolean;
  adminPortalUser: string | null;
  adminPortalMode: AdminPortalMode;
  hasPasswordProvider: boolean;
  authError: string | null;
  authProviderDisabled: boolean;
  authUnauthorizedDomain: boolean;
  sessionNotice: string | null;
  clearAuthError: () => void;
  clearSessionNotice: () => void;
  refreshAdminPortalStatus: () => Promise<AdminPortalMode>;
  loginAdminPortal: (username: string, password: string) => Promise<AuthActionResult>;
  claimAdminPortal: (username: string, password: string) => Promise<AuthActionResult>;
  loginWithEmail: (email: string, password: string) => Promise<AuthActionResult>;
  registerWithEmail: (
    fullName: string,
    email: string,
    password: string,
  ) => Promise<AuthActionResult>;
  loginWithGoogle: () => Promise<AuthActionResult>;
  sendPasswordReset: (email: string) => Promise<AuthActionResult>;
  resendVerificationEmail: () => Promise<AuthActionResult>;
  refreshAuthUser: () => Promise<{ verified: boolean; error?: string }>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<AuthActionResult>;
  saveMyProfile: (input: UserProfileUpdateInput) => Promise<AuthActionResult>;
  logout: (notice?: string) => Promise<void>;
}

const SalonContext = createContext<SalonContextValue | null>(null);

const EXPIRED_TOKEN_CODES = new Set([
  'auth/user-token-expired',
  'auth/id-token-revoked',
  'auth/user-disabled',
  'auth/user-not-found',
]);

function sortByOrder<T extends { sortOrder?: number; title?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const ao = a.sortOrder ?? 999;
    const bo = b.sortOrder ?? 999;
    if (ao !== bo) return ao - bo;
    return (a.title ?? '').localeCompare(b.title ?? '');
  });
}

function getTimestampMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts) {
    const fn = (ts as { toMillis?: () => number }).toMillis;
    if (typeof fn === 'function') return fn.call(ts);
  }
  return 0;
}

export function SalonProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authTick, setAuthTick] = useState(0);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isBootstrapAdmin, setIsBootstrapAdmin] = useState(false);
  // Server-verified Admin Portal session token held strictly in React memory (never persisted to web storage)
  const [adminPortalSession, setAdminPortalSession] = useState<AdminPortalSession | null>(null);
  const [adminPortalMode, setAdminPortalMode] = useState<AdminPortalMode>('loading');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authProviderDisabled, setAuthProviderDisabled] = useState(false);
  const [authUnauthorizedDomain, setAuthUnauthorizedDomain] = useState(false);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [myInquiries, setMyInquiries] = useState<AppointmentInquiry[]>([]);

  const [publicServices, setPublicServices] = useState<ServiceItem[] | null>(null);
  const [publicGallery, setPublicGallery] = useState<GalleryItem[] | null>(null);
  const [publicTestimonials, setPublicTestimonials] = useState<TestimonialItem[] | null>(null);
  const [liveSettings, setLiveSettings] = useState<SalonSettings | null>(null);

  const [adminServicesRaw, setAdminServicesRaw] = useState<ServiceItem[] | null>(null);
  const [adminGalleryRaw, setAdminGalleryRaw] = useState<GalleryItem[] | null>(null);
  const [adminTestimonialsRaw, setAdminTestimonialsRaw] = useState<TestimonialItem[] | null>(null);
  const [inquiries, setInquiries] = useState<AppointmentInquiry[]>([]);

  const [loadingData, setLoadingData] = useState(false);
  const [dataNotice, setDataNotice] = useState<string | null>(null);

  const clearProtectedState = useCallback(() => {
    setUserProfile(null);
    setMyInquiries([]);
    setPublicServices(null);
    setPublicGallery(null);
    setPublicTestimonials(null);
    setLiveSettings(null);
    setAdminServicesRaw(null);
    setAdminGalleryRaw(null);
    setAdminTestimonialsRaw(null);
    setInquiries([]);
    setDataNotice(null);
    setLoadingData(false);
  }, []);

  // 1. Track Firebase Authentication, ID Token changes & Verified Admin Role
  useEffect(() => {
    let active = true;

    const unsubscribe = onIdTokenChanged(auth, async (nextUser) => {
      if (!active) return;

      if (!nextUser) {
        setUser(null);
        setIsAdmin(false);
        setIsBootstrapAdmin(false);
        clearProtectedState();
        setAuthReady(true);
        return;
      }

      setUser(nextUser);
      setAuthTick((t) => t + 1);

      const verified = Boolean(nextUser.emailVerified);
      const email = (nextUser.email ?? '').toLowerCase();
      const bootstrap = verified && email === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
      setIsBootstrapAdmin(bootstrap);

      if (!verified) {
        setIsAdmin(false);
        clearProtectedState();
        setAuthReady(true);
        return;
      }

      // Sync verified admin role strictly from Firestore /admins/{uid} (never client storage)
      if (bootstrap) {
        setIsAdmin(true);
      } else {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
          if (!active) return;
          setIsAdmin(adminDoc.exists() && adminDoc.data()?.role === 'admin');
        } catch {
          if (!active) return;
          setIsAdmin(false);
        }
      }

      // Ensure private /users/{uid} profile document exists with locked 'customer' role
      try {
        const synced = await ensureUserProfile(nextUser);
        if (active && synced) {
          setUserProfile(synced);
        }
      } catch {
        // Logged via handleFirestoreError inside ensureUserProfile
      }

      if (active) {
        setAuthReady(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [clearProtectedState]);

  const isVerifiedAuthenticated = Boolean(user && user.emailVerified);
  const hasAdminPortalSession = Boolean(
    adminPortalSession && adminPortalSession.expiresAt > Date.now(),
  );
  const effectiveIsAdmin = isAdmin || hasAdminPortalSession;
  const effectiveIsAuthenticated = isVerifiedAuthenticated || hasAdminPortalSession;
  const currentUid = user?.uid ?? null;
  const currentEmailVerified = Boolean(user?.emailVerified);

  const refreshAdminPortalStatus = useCallback(async (): Promise<AdminPortalMode> => {
    try {
      const headers: Record<string, string> = {};
      if (adminPortalSession?.token) {
        headers.Authorization = `Bearer ${adminPortalSession.token}`;
      }
      const res = await fetch('/api/admin/status', {
        method: 'GET',
        headers,
        cache: 'no-store',
      });
      if (!res.ok) {
        setAdminPortalMode('unavailable');
        return 'unavailable';
      }
      const data = (await res.json()) as {
        mode?: 'env' | 'claimed' | 'unclaimed';
        authenticated?: boolean;
      };
      const nextMode: AdminPortalMode =
        data.mode === 'env' || data.mode === 'claimed' || data.mode === 'unclaimed'
          ? data.mode
          : 'unavailable';
      setAdminPortalMode(nextMode);
      if (adminPortalSession && !data.authenticated) {
        setAdminPortalSession(null);
        setSessionNotice('Your admin portal session expired. Please sign in again.');
      }
      return nextMode;
    } catch {
      setAdminPortalMode('unavailable');
      return 'unavailable';
    }
  }, [adminPortalSession]);

  // Verify admin portal token on visibility resume / expiry
  useEffect(() => {
    if (!adminPortalSession) return;
    const msRemaining = Math.max(1000, adminPortalSession.expiresAt - Date.now());
    const expiryTimer = window.setTimeout(() => {
      setAdminPortalSession(null);
      setSessionNotice('Your admin portal session expired. Please sign in again.');
    }, msRemaining);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void refreshAdminPortalStatus();
      }
    };
    window.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(expiryTimer);
      window.removeEventListener('visibilitychange', onVisibility);
    };
  }, [adminPortalSession, refreshAdminPortalStatus]);

  const loginAdminPortal = useCallback(
    async (username: string, password: string): Promise<AuthActionResult> => {
      setAuthError(null);
      setSessionNotice(null);
      try {
        const res = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: username.trim(), password }),
          cache: 'no-store',
        });
        const data = (await res.json()) as {
          ok?: boolean;
          mode?: 'env' | 'claimed' | 'unclaimed';
          username?: string;
          token?: string;
          expiresAt?: number;
          error?: string;
        };
        if (data.mode) {
          setAdminPortalMode(data.mode);
        }
        if (!res.ok || !data.ok || !data.token || !data.username || !data.expiresAt) {
          return {
            ok: false,
            error: data.error || 'Invalid admin username or password.',
          };
        }
        setAdminPortalSession({
          username: data.username,
          token: data.token,
          expiresAt: data.expiresAt,
        });
        return { ok: true };
      } catch {
        setAdminPortalMode('unavailable');
        return {
          ok: false,
          error: 'Admin verification server is temporarily unreachable. Please retry or use Google sign-in.',
        };
      }
    },
    [],
  );

  const claimAdminPortal = useCallback(
    async (username: string, password: string): Promise<AuthActionResult> => {
      setAuthError(null);
      setSessionNotice(null);
      try {
        const res = await fetch('/api/admin/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: username.trim(), password }),
          cache: 'no-store',
        });
        const data = (await res.json()) as {
          ok?: boolean;
          mode?: 'env' | 'claimed' | 'unclaimed';
          username?: string;
          token?: string;
          expiresAt?: number;
          error?: string;
        };
        if (data.mode) {
          setAdminPortalMode(data.mode);
        } else if (res.status === 409) {
          void refreshAdminPortalStatus();
        }
        if (!res.ok || !data.ok || !data.token || !data.username || !data.expiresAt) {
          return {
            ok: false,
            error: data.error || 'Unable to save admin credentials. Please try again.',
          };
        }
        setAdminPortalSession({
          username: data.username,
          token: data.token,
          expiresAt: data.expiresAt,
        });
        return { ok: true };
      } catch {
        setAdminPortalMode('unavailable');
        return {
          ok: false,
          error: 'Admin setup server is temporarily unreachable. Please try again.',
        };
      }
    },
    [refreshAdminPortalStatus],
  );

  // 2. Session Expiration Guard — verify token on tab resume / periodic check
  useEffect(() => {
    if (!authReady || !currentUid) return;

    const verifySession = async () => {
      const current = auth.currentUser;
      if (!current) return;
      try {
        await current.getIdToken(false);
      } catch (err) {
        const code = (err as { code?: string })?.code ?? '';
        if (EXPIRED_TOKEN_CODES.has(code)) {
          await signOut(auth).catch(() => undefined);
          clearProtectedState();
          setSessionNotice('Your session has expired. Please sign in again.');
        }
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void verifySession();
      }
    };

    window.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', verifySession);
    const interval = window.setInterval(() => {
      void verifySession();
    }, 10 * 60 * 1000);

    return () => {
      window.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', verifySession);
      window.clearInterval(interval);
    };
  }, [authReady, currentUid, clearProtectedState]);

  // 3. Subscribe to Member Catalog + Own Profile + Own Inquiries ONLY when email-verified & authenticated
  useEffect(() => {
    if (!authReady || !currentUid || !currentEmailVerified) {
      clearProtectedState();
      return;
    }

    let mounted = true;
    setLoadingData(true);

    const servicesQ = query(
      collection(db, 'services'),
      where('isActive', '==', true),
      limit(100),
    );
    const galleryQ = query(
      collection(db, 'gallery'),
      where('isPublished', '==', true),
      limit(100),
    );
    const testimonialsQ = query(
      collection(db, 'testimonials'),
      where('isPublished', '==', true),
      limit(60),
    );
    const myInquiriesQ = query(
      collection(db, 'inquiries'),
      where('userId', '==', currentUid),
      limit(50),
    );
    const settingsRef = doc(db, 'settings', 'salon');
    const profileRef = doc(db, 'users', currentUid);

    const safeReport = (err: unknown, op: OperationType, path: string) => {
      try {
        handleFirestoreError(err, op, path);
      } catch (wrapped) {
        if (!mounted) return;
        const msg = wrapped instanceof Error ? wrapped.message : String(wrapped);
        if (msg.toLowerCase().includes('quota')) {
          setDataNotice(
            'Firestore daily free-tier read quota reached. Showing curated default catalog until quota resets tomorrow.',
          );
        }
      }
    };

    const unsubServices = onSnapshot(
      servicesQ,
      (snap) => {
        if (!mounted) return;
        const rows = snap.docs.map(
          (d) => ({ id: d.id, ...(d.data() as Omit<ServiceItem, 'id'>) }),
        );
        setPublicServices(sortByOrder(rows));
        setLoadingData(false);
      },
      (error) => {
        if (mounted) setLoadingData(false);
        safeReport(error, OperationType.LIST, 'services');
      },
    );

    const unsubGallery = onSnapshot(
      galleryQ,
      (snap) => {
        if (!mounted) return;
        const rows = snap.docs.map((d) => {
          const data = d.data() as Omit<GalleryItem, 'id'>;
          return {
            id: d.id,
            ...data,
            imageUrl: mapLegacyStudioImage(data.imageUrl),
            beforeImageUrl: mapLegacyStudioImage(data.beforeImageUrl),
          };
        });
        setPublicGallery(sortByOrder(rows));
      },
      (error) => safeReport(error, OperationType.LIST, 'gallery'),
    );

    const unsubTestimonials = onSnapshot(
      testimonialsQ,
      (snap) => {
        if (!mounted) return;
        const rows = snap.docs.map(
          (d) => ({ id: d.id, ...(d.data() as Omit<TestimonialItem, 'id'>) }),
        );
        rows.sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
        setPublicTestimonials(rows);
      },
      (error) => safeReport(error, OperationType.LIST, 'testimonials'),
    );

    const unsubSettings = onSnapshot(
      settingsRef,
      (snap) => {
        if (!mounted) return;
        if (snap.exists()) {
          setLiveSettings({
            ...DEFAULT_SALON_SETTINGS,
            ...(snap.data() as Partial<SalonSettings>),
          });
        } else {
          setLiveSettings(null);
        }
      },
      (error) => safeReport(error, OperationType.GET, 'settings/salon'),
    );

    const unsubProfile = onSnapshot(
      profileRef,
      (snap) => {
        if (!mounted) return;
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        }
      },
      (error) => safeReport(error, OperationType.GET, `users/${currentUid}`),
    );

    const unsubMyInq = onSnapshot(
      myInquiriesQ,
      (snap) => {
        if (!mounted) return;
        const rows = snap.docs.map(
          (d) => ({ id: d.id, ...(d.data() as Omit<AppointmentInquiry, 'id'>) }),
        );
        rows.sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
        setMyInquiries(rows);
      },
      (error) => safeReport(error, OperationType.LIST, 'inquiries (own)'),
    );

    return () => {
      mounted = false;
      unsubServices();
      unsubGallery();
      unsubTestimonials();
      unsubSettings();
      unsubProfile();
      unsubMyInq();
    };
  }, [authReady, currentUid, currentEmailVerified, clearProtectedState]);

  // 4. Subscribe to Full Admin Collections ONLY when authenticated as verified bootstrap admin
  useEffect(() => {
    if (!authReady || !isBootstrapAdmin || !currentUid || !currentEmailVerified) {
      setAdminServicesRaw(null);
      setAdminGalleryRaw(null);
      setAdminTestimonialsRaw(null);
      setInquiries([]);
      return;
    }

    let mounted = true;
    const safeReport = (err: unknown, op: OperationType, path: string) => {
      try {
        handleFirestoreError(err, op, path);
      } catch {
        // Logged in structured JSON format by handleFirestoreError
      }
    };

    const unsubSvc = onSnapshot(
      query(collection(db, 'services'), limit(200)),
      (snap) => {
        if (!mounted) return;
        const rows = snap.docs.map(
          (d) => ({ id: d.id, ...(d.data() as Omit<ServiceItem, 'id'>) }),
        );
        setAdminServicesRaw(sortByOrder(rows));
      },
      (error) => safeReport(error, OperationType.LIST, 'services'),
    );

    const unsubGal = onSnapshot(
      query(collection(db, 'gallery'), limit(200)),
      (snap) => {
        if (!mounted) return;
        const rows = snap.docs.map((d) => {
          const data = d.data() as Omit<GalleryItem, 'id'>;
          return {
            id: d.id,
            ...data,
            imageUrl: mapLegacyStudioImage(data.imageUrl),
            beforeImageUrl: mapLegacyStudioImage(data.beforeImageUrl),
          };
        });
        setAdminGalleryRaw(sortByOrder(rows));
      },
      (error) => safeReport(error, OperationType.LIST, 'gallery'),
    );

    const unsubRev = onSnapshot(
      query(collection(db, 'testimonials'), limit(200)),
      (snap) => {
        if (!mounted) return;
        const rows = snap.docs.map(
          (d) => ({ id: d.id, ...(d.data() as Omit<TestimonialItem, 'id'>) }),
        );
        rows.sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
        setAdminTestimonialsRaw(rows);
      },
      (error) => safeReport(error, OperationType.LIST, 'testimonials'),
    );

    const unsubInq = onSnapshot(
      query(collection(db, 'inquiries'), limit(250)),
      (snap) => {
        if (!mounted) return;
        const rows = snap.docs.map(
          (d) => ({ id: d.id, ...(d.data() as Omit<AppointmentInquiry, 'id'>) }),
        );
        rows.sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
        setInquiries(rows);
      },
      (error) => safeReport(error, OperationType.LIST, 'inquiries'),
    );

    return () => {
      mounted = false;
      unsubSvc();
      unsubGal();
      unsubRev();
      unsubInq();
    };
  }, [authReady, isBootstrapAdmin, currentUid, currentEmailVerified]);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
    setAuthProviderDisabled(false);
    setAuthUnauthorizedDomain(false);
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      setAuthError(null);
      setAuthProviderDisabled(false);
      setAuthUnauthorizedDomain(false);
      setSessionNotice(null);
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        const msg = 'Please enter both your email address and password.';
        setAuthError(msg);
        return { ok: false, error: msg };
      }

      try {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        if (!cred.user.emailVerified) {
          return { ok: true, needsVerification: true };
        }
        return { ok: true };
      } catch (err) {
        const mapped = mapAuthErrorMessage(err);
        setAuthError(mapped.message);
        setAuthProviderDisabled(Boolean(mapped.isProviderDisabled));
        return {
          ok: false,
          error: mapped.message,
          isProviderDisabled: mapped.isProviderDisabled,
        };
      }
    },
    [],
  );

  const registerWithEmail = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
    ): Promise<AuthActionResult> => {
      setAuthError(null);
      setAuthProviderDisabled(false);
      setAuthUnauthorizedDomain(false);
      setSessionNotice(null);

      const cleanName = fullName.trim().slice(0, FIELD_LIMITS.user.fullNameMax);
      const cleanEmail = email.trim().toLowerCase();

      if (cleanName.length < FIELD_LIMITS.user.fullNameMin) {
        const msg = 'Please enter your full name (at least 2 characters).';
        setAuthError(msg);
        return { ok: false, error: msg };
      }
      if (password.length < FIELD_LIMITS.user.passwordMin) {
        const msg = `Password must be at least ${FIELD_LIMITS.user.passwordMin} characters long.`;
        setAuthError(msg);
        return { ok: false, error: msg };
      }

      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName });
        await sendEmailVerification(cred.user, {
          url: `${window.location.origin}${window.location.pathname}`,
        });
        setUser(auth.currentUser);
        setAuthTick((t) => t + 1);
        return { ok: true, needsVerification: true };
      } catch (err) {
        const mapped = mapAuthErrorMessage(err);
        setAuthError(mapped.message);
        setAuthProviderDisabled(Boolean(mapped.isProviderDisabled));
        return {
          ok: false,
          error: mapped.message,
          isProviderDisabled: mapped.isProviderDisabled,
        };
      }
    },
    [],
  );

  const loginWithGoogle = useCallback(async (): Promise<AuthActionResult> => {
    setAuthError(null);
    setAuthProviderDisabled(false);
    setAuthUnauthorizedDomain(false);
    setSessionNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
      return { ok: true };
    } catch (err) {
      const mapped = mapAuthErrorMessage(err);
      console.error('[Auth] Google sign-in error:', mapped.code || 'unknown', err);
      setAuthError(mapped.message);
      setAuthProviderDisabled(Boolean(mapped.isProviderDisabled));
      setAuthUnauthorizedDomain(Boolean(mapped.isUnauthorizedDomain));
      return {
        ok: false,
        error: mapped.message,
        isProviderDisabled: mapped.isProviderDisabled,
        isUnauthorizedDomain: mapped.isUnauthorizedDomain,
      };
    }
  }, []);

  const sendPasswordReset = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      setAuthError(null);
      setAuthProviderDisabled(false);
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) {
        const msg = 'Please enter your registered email address.';
        setAuthError(msg);
        return { ok: false, error: msg };
      }
      try {
        await sendPasswordResetEmail(auth, cleanEmail, {
          url: `${window.location.origin}${window.location.pathname}`,
        });
        return { ok: true };
      } catch (err) {
        const mapped = mapAuthErrorMessage(err);
        setAuthError(mapped.message);
        setAuthProviderDisabled(Boolean(mapped.isProviderDisabled));
        return {
          ok: false,
          error: mapped.message,
          isProviderDisabled: mapped.isProviderDisabled,
        };
      }
    },
    [],
  );

  const resendVerificationEmail = useCallback(async (): Promise<AuthActionResult> => {
    const current = auth.currentUser;
    if (!current) {
      return { ok: false, error: 'No active account found. Please sign in again.' };
    }
    try {
      await sendEmailVerification(current, {
        url: `${window.location.origin}${window.location.pathname}`,
      });
      return { ok: true };
    } catch (err) {
      const mapped = mapAuthErrorMessage(err);
      return { ok: false, error: mapped.message };
    }
  }, []);

  const refreshAuthUser = useCallback(async (): Promise<{
    verified: boolean;
    error?: string;
  }> => {
    const current = auth.currentUser;
    if (!current) {
      return { verified: false, error: 'Session ended. Please sign in again.' };
    }
    try {
      await reload(current);
      // Force-refresh ID token so Firestore rules immediately see email_verified == true
      await current.getIdToken(true);
      const refreshed = auth.currentUser;
      setUser(refreshed);
      setAuthTick((t) => t + 1);
      return { verified: Boolean(refreshed?.emailVerified) };
    } catch (err) {
      const mapped = mapAuthErrorMessage(err);
      return { verified: false, error: mapped.message };
    }
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<AuthActionResult> => {
      const current = auth.currentUser;
      if (!current || !current.email) {
        return { ok: false, error: 'You must be signed in to update your password.' };
      }
      if (newPassword.length < FIELD_LIMITS.user.passwordMin) {
        return {
          ok: false,
          error: `New password must be at least ${FIELD_LIMITS.user.passwordMin} characters.`,
        };
      }
      try {
        const credential = EmailAuthProvider.credential(current.email, currentPassword);
        await reauthenticateWithCredential(current, credential);
        await updatePassword(current, newPassword);
        return { ok: true };
      } catch (err) {
        const mapped = mapAuthErrorMessage(err);
        return { ok: false, error: mapped.message };
      }
    },
    [],
  );

  const saveMyProfile = useCallback(
    async (input: UserProfileUpdateInput): Promise<AuthActionResult> => {
      const current = auth.currentUser;
      if (!current || !current.emailVerified) {
        return { ok: false, error: 'Please sign in with a verified account.' };
      }
      try {
        await updateUserProfile(current.uid, input);
        setUser(auth.currentUser);
        setAuthTick((t) => t + 1);
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to save profile changes.',
        };
      }
    },
    [],
  );

  const logout = useCallback(
    async (notice?: string) => {
      setAuthError(null);
      setAuthProviderDisabled(false);
      setAuthUnauthorizedDomain(false);
      const tokenToRevoke = adminPortalSession?.token;
      setAdminPortalSession(null);
      if (tokenToRevoke) {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${tokenToRevoke}` },
          cache: 'no-store',
        }).catch(() => undefined);
      }
      if (auth.currentUser) {
        await signOut(auth);
      }
      setUser(null);
      setIsAdmin(false);
      setIsBootstrapAdmin(false);
      clearProtectedState();
      if (notice) {
        setSessionNotice(notice);
      }
    },
    [adminPortalSession?.token, clearProtectedState],
  );

  const hasPasswordProvider = useMemo(() => {
    void authTick;
    return Boolean(user?.providerData.some((p) => p.providerId === 'password'));
  }, [user, authTick]);

  const isDatabaseSeeded = useMemo(() => {
    if (adminServicesRaw !== null) return adminServicesRaw.length > 0;
    return (publicServices?.length ?? 0) > 0;
  }, [adminServicesRaw, publicServices]);

  const services = useMemo(() => {
    if (!effectiveIsAuthenticated) return [];
    if (publicServices && publicServices.length > 0) return publicServices;
    return DEFAULT_SERVICES;
  }, [effectiveIsAuthenticated, publicServices]);

  const gallery = useMemo(() => {
    if (!effectiveIsAuthenticated) return [];
    if (publicGallery && publicGallery.length > 0) return publicGallery;
    return DEFAULT_GALLERY_ITEMS;
  }, [effectiveIsAuthenticated, publicGallery]);

  const testimonials = useMemo(() => {
    if (!effectiveIsAuthenticated) return [];
    if (publicTestimonials && publicTestimonials.length > 0) return publicTestimonials;
    return DEFAULT_TESTIMONIALS;
  }, [effectiveIsAuthenticated, publicTestimonials]);

  const settings = useMemo(() => {
    return liveSettings ?? DEFAULT_SALON_SETTINGS;
  }, [liveSettings]);

  const adminServices = useMemo(() => {
    if (!effectiveIsAdmin) return [];
    if (adminServicesRaw && adminServicesRaw.length > 0) return adminServicesRaw;
    if (publicServices && publicServices.length > 0) return publicServices;
    return DEFAULT_SERVICES;
  }, [effectiveIsAdmin, adminServicesRaw, publicServices]);

  const adminGallery = useMemo(() => {
    if (!effectiveIsAdmin) return [];
    if (adminGalleryRaw && adminGalleryRaw.length > 0) return adminGalleryRaw;
    if (publicGallery && publicGallery.length > 0) return publicGallery;
    return DEFAULT_GALLERY_ITEMS;
  }, [effectiveIsAdmin, adminGalleryRaw, publicGallery]);

  const adminTestimonials = useMemo(() => {
    if (!effectiveIsAdmin) return [];
    if (adminTestimonialsRaw && adminTestimonialsRaw.length > 0) return adminTestimonialsRaw;
    if (publicTestimonials && publicTestimonials.length > 0) return publicTestimonials;
    return DEFAULT_TESTIMONIALS;
  }, [effectiveIsAdmin, adminTestimonialsRaw, publicTestimonials]);

  const value = useMemo<SalonContextValue>(() => {
    void authTick;
    return {
      services,
      gallery,
      testimonials,
      settings,
      userProfile,
      myInquiries,
      adminServices,
      adminGallery,
      adminTestimonials,
      inquiries,
      loadingData,
      isDatabaseSeeded,
      dataNotice,
      user,
      authReady,
      isAuthenticated: effectiveIsAuthenticated,
      needsEmailVerification: Boolean(user && !user.emailVerified && !hasAdminPortalSession),
      isAdmin: effectiveIsAdmin,
      isFirebaseAdmin: isAdmin,
      isBootstrapAdmin,
      adminPortalUser: hasAdminPortalSession ? adminPortalSession?.username ?? null : null,
      adminPortalMode,
      hasPasswordProvider,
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
      changePassword,
      saveMyProfile,
      logout,
    };
  }, [
    authTick,
    services,
    gallery,
    testimonials,
    settings,
    userProfile,
    myInquiries,
    adminServices,
    adminGallery,
    adminTestimonials,
    inquiries,
    loadingData,
    isDatabaseSeeded,
    dataNotice,
    user,
    authReady,
    effectiveIsAuthenticated,
    hasAdminPortalSession,
    effectiveIsAdmin,
    isAdmin,
    isBootstrapAdmin,
    adminPortalSession,
    adminPortalMode,
    hasPasswordProvider,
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
    changePassword,
    saveMyProfile,
    logout,
  ]);

  return <SalonContext.Provider value={value}>{children}</SalonContext.Provider>;
}

export function useSalon(): SalonContextValue {
  const ctx = useContext(SalonContext);
  if (!ctx) throw new Error('useSalon must be used inside SalonProvider');
  return ctx;
}
