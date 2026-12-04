import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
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

// Configure persistent authenticated sessions securely via Firebase Auth
void setPersistence(auth, browserLocalPersistence).catch(() => {
  // Fallback to default browser persistence in strict private windows
});

export const firebaseProjectInfo = {
  projectId: firebaseConfig.projectId,
  databaseId: firebaseConfig.firestoreDatabaseId,
  storageBucket: firebaseConfig.storageBucket,
  authProvidersConsoleUrl: `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`,
};

/**
 * Translates Firebase Auth error codes into clear, user-safe messages
 * without leaking sensitive internal metadata.
 */
export function mapAuthErrorMessage(error: unknown): {
  message: string;
  code: string;
  isProviderDisabled?: boolean;
} {
  const code = (error as { code?: string })?.code ?? '';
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
      return {
        code,
        message: 'Network connection interrupted. Please check your internet connection and retry.',
      };
    case 'auth/popup-closed-by-user':
      return {
        code,
        message: 'Sign-in popup was closed before completing.',
      };
    case 'auth/popup-blocked':
      return {
        code,
        message: 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.',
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
      return {
        code,
        isProviderDisabled: true,
        message:
          'Email/Password sign-in is not yet enabled in Firebase Console. Enable it under Authentication → Sign-in method → Email/Password, or use Continue with Google.',
      };
    default:
      return {
        code,
        message:
          error instanceof Error && error.message
            ? error.message.replace(/^Firebase:\s*/i, '').replace(/\s*\(auth\/[^)]+\)\.?$/i, '')
            : 'Authentication request failed. Please try again.',
      };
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
