import { initializeApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'demo-api-key',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'demo.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-scorekeepr',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'demo.appspot.com',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '000000000000',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:000000000000:web:0000000000000000',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// Analytics is initialized only after user consent
export let analytics: Analytics | null = null;

export async function enableAnalytics(): Promise<void> {
  if (analytics) return; // Already initialized
  if (import.meta.env.DEV) return; // Skip in development

  const supported = await isSupported();
  if (supported) {
    analytics = getAnalytics(app);
  }
}

// Connect to emulator in development (use current hostname for LAN access)
if (import.meta.env.DEV) {
  connectFirestoreEmulator(db, window.location.hostname, 8080);
}

export default app;
