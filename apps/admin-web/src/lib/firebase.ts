import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, connectAuthEmulator, type Auth } from "firebase/auth";
import {
  initializeFirestore,
  getFirestore,
  connectFirestoreEmulator,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

const globalForFirebase = globalThis as unknown as {
  __warbaApp?: FirebaseApp;
  __warbaAuth?: Auth;
  __warbaDb?: Firestore;
  __warbaEmulatorsConnected?: boolean;
};

export function getFirebaseClient() {
  if (!isFirebaseConfigured) {
    return { app: null, auth: null, db: null, mode: "dev-fixtures" as const };
  }

  if (!globalForFirebase.__warbaApp) {
    const appInstance = getApps().length
      ? getApps()[0]!
      : initializeApp(firebaseConfig);
    const authInstance = getAuth(appInstance);
    let dbInstance: Firestore;
    try {
      // Auto-detect long polling (fast HTTP/2 WebChannel when available, safe fallback behind proxies)
      // + IndexedDB persistent local cache for instant <15ms cold loads across tabs.
      dbInstance = initializeFirestore(appInstance, {
        experimentalAutoDetectLongPolling: true,
        ...(typeof window !== "undefined"
          ? {
              localCache: persistentLocalCache({
                tabManager: persistentMultipleTabManager(),
              }),
            }
          : {}),
      });
    } catch {
      dbInstance = getFirestore(appInstance);
    }

    if (
      process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR === "true" &&
      !globalForFirebase.__warbaEmulatorsConnected &&
      typeof window !== "undefined"
    ) {
      connectAuthEmulator(authInstance, "http://127.0.0.1:9099", {
        disableWarnings: true,
      });
      connectFirestoreEmulator(dbInstance, "127.0.0.1", 8080);
      globalForFirebase.__warbaEmulatorsConnected = true;
    }

    globalForFirebase.__warbaApp = appInstance;
    globalForFirebase.__warbaAuth = authInstance;
    globalForFirebase.__warbaDb = dbInstance;
  }

  return {
    app: globalForFirebase.__warbaApp,
    auth: globalForFirebase.__warbaAuth!,
    db: globalForFirebase.__warbaDb!,
    mode: "firebase" as const,
  };
}
