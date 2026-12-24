import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';
import {
  getAuth,
  browserLocalPersistence,
  setPersistence,
  GoogleAuthProvider,
  type Auth,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyA3c97R_0ql9OEuypB5oTYN5xLlz2iLG4M',
  authDomain: 'swept-9c85f.firebaseapp.com',
  projectId: 'swept-9c85f',
  storageBucket: 'swept-9c85f.firebasestorage.app',
  messagingSenderId: '63730470438',
  appId: '1:63730470438:web:4d87c3948906de9656e0e7',
  measurementId: 'G-PHSQFX1KY7',
};

// Initialize Firebase only once
export const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const auth: Auth = getAuth(app);
export const db: Firestore = getFirestore(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Persist session across reloads and browser restarts
export const persistenceReady: Promise<void> =
  typeof window !== 'undefined'
    ? setPersistence(auth, browserLocalPersistence).catch(() => {
        // Fallback to Firebase default persistence if storage is restricted
      })
    : Promise.resolve();

let analyticsInstance: Analytics | null = null;

export const analyticsPromise: Promise<Analytics | null> =
  typeof window !== 'undefined'
    ? isSupported()
        .then((supported) => {
          if (supported) {
            analyticsInstance = getAnalytics(app);
          }
          return analyticsInstance;
        })
        .catch(() => null)
    : Promise.resolve(null);

export function getInitializedAnalytics(): Analytics | null {
  return analyticsInstance;
}
