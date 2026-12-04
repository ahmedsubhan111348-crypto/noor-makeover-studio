import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  inMemoryPersistence,
  setPersistence,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';
import { OperationType, type FirestoreErrorInfo } from '../types';

export const BOOTSTRAP_ADMIN_EMAIL = 'ahmedsubhan111348@gmail.com';

const app = initializeApp(firebaseConfig);

// CRITICAL: Pass the provisioned firestoreDatabaseId explicitly.
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Configure persistent authenticated sessions with safe fallbacks for Safari / private / in-app browsers
void setPersistence(auth, browserLocalPersistence)
  .catch(() => setPersistence(auth, browserSessionPersistence))
  .catch(() => setPersistence(auth, inMemoryPersistence))
  .catch(() => undefined);

export const firebaseProjectInfo = {
  projectId: firebaseConfig.projectId,
  databaseId: firebaseConfig.firestoreDatabaseId,
  storageBucket: firebaseConfig.storageBucket,
  authProvidersConsoleUrl: `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`,
  authorizedDomainsConsoleUrl: `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`,
  oauthAudienceConsoleUrl: `https://console.cloud.google.com/auth/audience?project=${firebaseConfig.projectId}`,
};

function extractAuthErrorCode(error: unknown): string {
  const rawCode = (error as { code?: unknown })?.code;
  if (typeof rawCode === 'string' && rawCode.trim()) {
    return rawCode.trim();
  }
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : '';
  const match = rawMessage.match(/\(?(auth\/[a-z0-9._:/-]+)\)?/i);
  if (match?.[1]) {
    return match[1].toLowerCase();
  }
  return '';
}

function getCurrentHostnameLabel(): string {
  if (typeof window !== 'undefined' && window.location.hostname) {
    return window.location.hostname;
  }
  return 'this domain';
}

/**
 * Translates Firebase Auth error codes into clear, actionable user-safe messages
 * and never collapses production SDK errors into a bare "Error" string.
 */
export function mapAuthErrorMessage(error: unknown): {
  message: string;
  code: string;
  isProviderDisabled?: boolean;
  isUnauthorizedDomain?: boolean;
} {
  const code = extractAuthErrorCode(error);
  const rawMessage = error instanceof Error ? error.message : '';
  const customDetail = (error as { customData?: { message?: unknown } })?.customData?.message;
  const serverHint = typeof customDetail === 'string' ? customDetail : '';
  const combinedHint = `${code} ${rawMessage} ${serverHint}`.toLowerCase();

  // Dynamic Firebase API-key HTTP referer block code: auth/requests-from-referer-<url>-are-blocked
  if (
    code.startsWith('auth/requests-from-referer-') ||
    combinedHint.includes('api_key_http_referrer_blocked') ||
    combinedHint.includes('requests-from-referer')
  ) {
    const host = getCurrentHostnameLabel();
    return {
      code: code || 'auth/requests-from-referer-blocked',
      isUnauthorizedDomain: true,
      message: `Google sign-in is blocked for "${host}" by API key website restrictions. Add this domain to Firebase Authorized Domains and your Google Cloud API key allowlist.`,
    };
  }

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        code,
        message: 'Invalid email or password. Please check your credentials and try again.',
      };
    case 'auth/invalid-email':
      return {
        code,
        message: 'Please enter a valid email address.',
      };
    case 'auth/email-already-in-use':
      return {
        code,
        message: 'An account with this email already exists. Please sign in or reset your password.',
      };
    case 'auth/weak-password':
      return {
        code,
        message: 'Password is too weak. Use at least 8 characters with letters and numbers.',
      };
    case 'auth/too-many-requests':
      return {
        code,
        message: 'Too many attempts detected. Please wait a few minutes and try again.',
      };
    case 'auth/user-disabled':
      return {
        code,
        message: 'This account has been disabled. Please contact Noor Makeover Studio on WhatsApp.',
      };
    case 'auth/user-token-expired':
    case 'auth/id-token-revoked':
      return {
        code,
        message: 'Your session has expired. Please sign in again.',
      };
    case 'auth/requires-recent-login':
      return {
        code,
        message: 'For your security, please verify your current password or sign in again before updating security settings.',
      };
    case 'auth/network-request-failed':
    case 'auth/timeout':
      return {
        code,
        message: 'Network connection interrupted or timed out. Please check your internet connection and retry.',
      };
    case 'auth/popup-closed-by-user':
    case 'auth/redirect-cancelled-by-user':
      return {
        code,
        message: 'Sign-in popup was closed before completing. Please try again and finish selecting your Google account.',
      };
    case 'auth/user-cancelled':
      return {
        code,
        message: 'Google sign-in permission was cancelled. Please click Continue with Google again and allow access to proceed.',
      };
    case 'auth/popup-blocked':
      return {
        code,
        message: 'Your browser blocked the Google sign-in popup. Please allow popups for this site (or open in Chrome/Safari instead of an in-app browser) and try again.',
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        message: 'A sign-in window is already open. Please complete sign-in in the open popup or try again.',
      };
    case 'auth/unauthorized-domain':
    case 'auth/app-not-authorized':
    case 'auth/unauthorized-continue-uri': {
      const host = getCurrentHostnameLabel();
      return {
        code,
        isUnauthorizedDomain: true,
        message: `Google sign-in is not yet authorized for "${host}". Add this domain under Firebase Console → Authentication → Settings → Authorized domains.`,
      };
    }
    case 'auth/account-exists-with-different-credential':
    case 'auth/credential-already-in-use':
      return {
        code,
        message: 'An account already exists with this email using a different sign-in method. Please sign in with your email and password first.',
      };
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/web-storage-unsupported':
    case 'auth/cors-unsupported':
    case 'auth/third-party-cookies-blocked':
      return {
        code,
        message: 'This browser restricts cookies or popups required for Google sign-in. Please open this link directly in Chrome or Safari and try again.',
      };
    case 'auth/internal-error':
      return {
        code,
        isUnauthorizedDomain: true,
        message: `Google sign-in could not finish on "${getCurrentHostnameLabel()}". Make sure popups/third-party cookies are allowed, the domain is in Firebase Authorized Domains, and Google OAuth is published.`,
      };
    case 'auth/expired-action-code':
      return {
        code,
        message: 'This verification or password reset link has expired. Please request a fresh link.',
      };
    case 'auth/invalid-action-code':
      return {
        code,
        message: 'This link is invalid or has already been used. Please request a new one.',
      };
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return {
        code,
        isProviderDisabled: true,
        message:
          'Google or email sign-in is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method.',
      };
    case 'auth/admin-restricted-operation':
      return {
        code,
        isProviderDisabled: true,
        message:
          'New account sign-ups are currently restricted in Firebase Authentication settings. Enable user sign-ups in Firebase Console.',
      };
    case 'auth/invalid-oauth-client-id':
    case 'auth/invalid-oauth-provider':
    case 'auth/auth-domain-config-required':
    case 'auth/invalid-api-key':
      return {
        code,
        isProviderDisabled: true,
        message: `Google sign-in configuration needs attention (${code}). Check the Google provider settings in Firebase Console.`,
      };
    case 'auth/missing-or-invalid-nonce':
    case 'auth/rejected-credential':
      return {
        code,
        message: 'Google returned an expired or rejected sign-in response. Please refresh the page and try again.',
      };
    case 'auth/quota-exceeded':
      return {
        code,
        message: 'Authentication limit temporarily reached. Please wait a short while and try again.',
      };
    default: {
      const cleaned = rawMessage
        .replace(/^Firebase:\s*/i, '')
        .replace(/\s*\(auth\/[^)]+\)\.?\s*$/i, '')
        .trim();
      const isGenericWord = !cleaned || /^error\.?$/i.test(cleaned);

      if (!isGenericWord) {
        return {
          code,
          message: code ? `${cleaned} (${code})` : cleaned,
        };
      }

      if (code) {
        return {
          code,
          message: `Sign-in could not be completed (${code}). Please try again or use email & password sign-in.`,
        };
      }

      return {
        code: '',
        message: 'Sign-in could not be completed. Please disable popup blockers, open in Chrome or Safari, and try again.',
      };
    }
  }
}

/**
 * Startup connectivity check against Firestore Enterprise database.
 */
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration — Firestore client is offline.');
      return false;
    }
    // Permission denied on /test/connection confirms live server reachability.
    return true;
  }
}

void testConnection();

/**
 * Structured Firestore error wrapper required for diagnostics and ErrorBoundary handling.
 */
export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
