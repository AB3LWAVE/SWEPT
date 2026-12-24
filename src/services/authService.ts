import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { updateProfile, type User } from 'firebase/auth';
import { db } from '../firebase';

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string | null;
  phoneNumber: string | null;
  photoURL: string | null;
  authMethods: string[];
  createdAt: string | null;
  lastSignInAt: string | null;
}

export function isSafeHttpsUrl(value: string): boolean {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getAuthMethodLabels(user: User): string[] {
  const labels = new Set<string>();
  user.providerData.forEach((p) => {
    if (p.providerId === 'google.com') labels.add('Google');
    else if (p.providerId === 'phone') labels.add('Phone (SMS)');
    else if (p.providerId) labels.add(p.providerId);
  });
  if (labels.size === 0) {
    if (user.phoneNumber) labels.add('Phone (SMS)');
    else if (user.email) labels.add('Google');
    else labels.add('Authenticated');
  }
  return Array.from(labels);
}

export function buildProfileFromAuth(user: User): UserProfileRecord {
  return {
    uid: user.uid,
    displayName: user.displayName || '',
    email: user.email || null,
    phoneNumber: user.phoneNumber || null,
    photoURL: user.photoURL && isSafeHttpsUrl(user.photoURL) ? user.photoURL : null,
    authMethods: getAuthMethodLabels(user),
    createdAt: user.metadata.creationTime || null,
    lastSignInAt: user.metadata.lastSignInTime || null,
  };
}

/**
 * Syncs minimal user profile data to Firestore if Firestore is enabled & permitted.
 * Never throws when Firestore is not yet enabled or rules block writes, so sign-in remains reliable.
 */
export async function syncUserProfileToFirestore(
  user: User,
  overrides?: { displayName?: string; photoURL?: string | null }
): Promise<{ synced: boolean; error?: string }> {
  try {
    const ref = doc(db, 'users', user.uid);
    const displayName = (overrides?.displayName ?? user.displayName ?? '').slice(0, 80);
    const rawPhoto = overrides?.photoURL !== undefined ? overrides.photoURL : user.photoURL;
    const photoURL = rawPhoto && isSafeHttpsUrl(rawPhoto) ? rawPhoto.slice(0, 500) : null;
    const methods = getAuthMethodLabels(user);

    const existing = await getDoc(ref);
    if (existing.exists()) {
      await setDoc(
        ref,
        {
          displayName,
          email: user.email || null,
          phoneNumber: user.phoneNumber || null,
          photoURL,
          authMethods: methods,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email: user.email || null,
        phoneNumber: user.phoneNumber || null,
        photoURL,
        authMethods: methods,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { synced: true };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'permission-denied') {
      return {
        synced: false,
        error: 'Cloud profile sync is awaiting Firestore security rules deployment.',
      };
    }
    return {
      synced: false,
      error: 'Saved to your Firebase account profile (cloud database sync unavailable).',
    };
  }
}

export async function updateUserDigitalIdentity(
  user: User,
  nextDisplayName: string,
  nextPhotoURL?: string
): Promise<{ profile: UserProfileRecord; firestoreSynced: boolean; note?: string }> {
  const cleanName = nextDisplayName.trim();
  if (!cleanName || cleanName.length > 80) {
    throw new Error('Display name must be between 1 and 80 characters.');
  }

  const trimmedPhoto = (nextPhotoURL ?? '').trim();
  if (trimmedPhoto && !isSafeHttpsUrl(trimmedPhoto)) {
    throw new Error('Profile picture URL must start with https://');
  }
  if (trimmedPhoto.length > 500) {
    throw new Error('Profile picture URL is too long.');
  }

  await updateProfile(user, {
    displayName: cleanName,
    photoURL: trimmedPhoto || null,
  });

  const sync = await syncUserProfileToFirestore(user, {
    displayName: cleanName,
    photoURL: trimmedPhoto || null,
  });

  return {
    profile: {
      ...buildProfileFromAuth(user),
      displayName: cleanName,
      photoURL: trimmedPhoto || null,
    },
    firestoreSynced: sync.synced,
    note: sync.error,
  };
}

export function formatAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing authentication.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in request was cancelled. Please try again.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not currently enabled in Firebase Authentication. Enable it in the Firebase Console.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Firebase Authentication yet. Add this domain under Authentication → Settings → Authorized domains in the Firebase Console.';
    case 'auth/invalid-phone-number':
      return 'Please enter a valid phone number including country code (for example, +251 912 345 678).';
    case 'auth/invalid-verification-code':
      return 'The verification code you entered is invalid. Please double-check the 6-digit SMS code.';
    case 'auth/code-expired':
      return 'This verification code has expired. Request a new code and try again.';
    case 'auth/session-expired':
      return 'Your verification session expired. Please request a new SMS code.';
    case 'auth/missing-verification-code':
      return 'Please enter the 6-digit verification code sent to your phone.';
    case 'auth/too-many-requests':
      return 'Too many attempts detected. Please wait a few minutes before trying again.';
    case 'auth/quota-exceeded':
      return 'SMS verification quota has been temporarily reached. Try Google Sign-In or try again later.';
    case 'auth/captcha-check-failed':
      return 'reCAPTCHA verification failed. Please refresh the page and complete the check again.';
    case 'auth/missing-app-credential':
      return 'Verification could not initialize. Please refresh and ensure this domain is authorized in Firebase.';
    case 'auth/network-request-failed':
      return 'Network error: authentication services are currently unreachable. Check your internet connection and try again.';
    case 'auth/user-token-expired':
    case 'auth/requires-recent-login':
      return 'Your session has expired. Please sign in again to continue.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact the club administrators.';
    case 'auth/internal-error':
      return 'Authentication service encountered a temporary error. Please try again.';
    default:
      if (error instanceof Error && error.message) {
        return error.message.replace(/^Firebase:\s*/i, '');
      }
      return 'Unable to complete authentication right now. Please try again.';
  }
}
